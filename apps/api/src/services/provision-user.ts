import type { PoolClient } from "pg";

import { getAppUserStateByUserId, type AppUserState } from "../db/app-users";
import { withDatabaseTransaction } from "../db/client";
import type { AppRole } from "../types/auth";

type ProvisionableRole = Extract<AppRole, "candidate" | "recruiter">;

type ProvisionUserInput = {
  userId: string;
  email: string | null;
  intendedRole: ProvisionableRole;
  firstName?: string;
  lastName?: string;
  organizationName?: string;
  userMetadata?: Record<string, unknown>;
};

type ProvisioningOutcome = {
  roleCreated: boolean;
  candidateProfileCreated: boolean;
  recruiterProfileCreated: boolean;
  organizationCreated: boolean;
};

export type ProvisionUserResult = {
  user: AppUserState & {
    id: string;
    email: string | null;
  };
  provisioning: ProvisioningOutcome & {
    intendedRole: ProvisionableRole;
    wasCreated: boolean;
    nextStep: string;
  };
};

export class ProvisioningConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ProvisioningConflictError";
  }
}

export class ProvisioningForbiddenError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ProvisioningForbiddenError";
  }
}

function readOptionalString(value: unknown) {
  if (typeof value !== "string") {
    return undefined;
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function resolveFirstName(input: ProvisionUserInput) {
  return (
    input.firstName ??
    readOptionalString(input.userMetadata?.first_name) ??
    readOptionalString(input.userMetadata?.given_name)
  );
}

function resolveLastName(input: ProvisionUserInput) {
  return (
    input.lastName ??
    readOptionalString(input.userMetadata?.last_name) ??
    readOptionalString(input.userMetadata?.family_name)
  );
}

function resolveOrganizationName(input: ProvisionUserInput) {
  return (
    input.organizationName ??
    readOptionalString(input.userMetadata?.organization_name) ??
    readOptionalString(input.userMetadata?.company_name) ??
    "New organization"
  );
}

async function ensureUserRole(client: PoolClient, userId: string, intendedRole: ProvisionableRole) {
  const existingRoleResult = await client.query<{
    role: AppRole;
    account_status: "active" | "suspended";
  }>(
    `
      select role, account_status
      from public.user_roles
      where user_id = $1
      limit 1
    `,
    [userId],
  );

  const existingRole = existingRoleResult.rows[0];

  if (!existingRole) {
    await client.query(
      `
        insert into public.user_roles (user_id, role)
        values ($1, $2)
      `,
      [userId, intendedRole],
    );

    return {
      roleCreated: true,
    };
  }

  if (existingRole.account_status === "suspended") {
    throw new ProvisioningForbiddenError("This account is suspended and cannot be provisioned.");
  }

  if (existingRole.role !== intendedRole) {
    throw new ProvisioningConflictError(
      `This account is already provisioned as ${existingRole.role} and cannot be reprovisioned as ${intendedRole}.`,
    );
  }

  return {
    roleCreated: false,
  };
}

async function ensureCandidateProfile(client: PoolClient, input: ProvisionUserInput) {
  const existingProfileResult = await client.query<{ id: number }>(
    `
      select id
      from public.candidate_profiles
      where user_id = $1
      limit 1
    `,
    [input.userId],
  );

  if (existingProfileResult.rows[0]) {
    return {
      candidateProfileCreated: false,
    };
  }

  await client.query(
    `
      insert into public.candidate_profiles (
        user_id,
        first_name,
        last_name
      )
      values ($1, $2, $3)
    `,
    [input.userId, resolveFirstName(input) ?? null, resolveLastName(input) ?? null],
  );

  return {
    candidateProfileCreated: true,
  };
}

async function ensureRecruiterProfile(client: PoolClient, input: ProvisionUserInput) {
  const existingProfileResult = await client.query<{ id: number }>(
    `
      select id
      from public.recruiter_profiles
      where user_id = $1
      limit 1
    `,
    [input.userId],
  );

  if (existingProfileResult.rows[0]) {
    return {
      recruiterProfileCreated: false,
    };
  }

  await client.query(
    `
      insert into public.recruiter_profiles (
        user_id,
        first_name,
        last_name
      )
      values ($1, $2, $3)
    `,
    [input.userId, resolveFirstName(input) ?? null, resolveLastName(input) ?? null],
  );

  return {
    recruiterProfileCreated: true,
  };
}

async function ensureRecruiterOrganization(client: PoolClient, input: ProvisionUserInput) {
  const existingMembershipResult = await client.query<{ organization_id: number }>(
    `
      select organization_id
      from public.organization_memberships
      where user_id = $1
      order by id asc
      limit 1
    `,
    [input.userId],
  );

  if (existingMembershipResult.rows[0]) {
    return {
      organizationCreated: false,
    };
  }

  const organizationResult = await client.query<{ id: number }>(
    `
      insert into public.organizations (
        name,
        created_by_user_id
      )
      values ($1, $2)
      returning id
    `,
    [resolveOrganizationName(input), input.userId],
  );

  const organization = organizationResult.rows[0];

  if (!organization) {
    throw new Error("Failed to create recruiter organization.");
  }

  await client.query(
    `
      insert into public.organization_memberships (
        organization_id,
        user_id,
        role
      )
      values ($1, $2, 'owner')
    `,
    [organization.id, input.userId],
  );

  return {
    organizationCreated: true,
  };
}

function getNextStep(intendedRole: ProvisionableRole, userState: AppUserState) {
  if (intendedRole === "candidate") {
    return userState.candidateProfile?.onboardingStatus === "completed"
      ? "candidate_dashboard"
      : "candidate_onboarding";
  }

  const firstOrganization = userState.organizations[0];

  if (!firstOrganization) {
    return "recruiter_setup";
  }

  return firstOrganization.recruiterStatus === "approved"
    ? "recruiter_dashboard"
    : "recruiter_setup_pending_review";
}

export async function provisionUser(input: ProvisionUserInput): Promise<ProvisionUserResult> {
  return withDatabaseTransaction(async (client) => {
    const roleResult = await ensureUserRole(client, input.userId, input.intendedRole);

    let candidateProfileCreated = false;
    let recruiterProfileCreated = false;
    let organizationCreated = false;

    if (input.intendedRole === "candidate") {
      const candidateResult = await ensureCandidateProfile(client, input);
      candidateProfileCreated = candidateResult.candidateProfileCreated;
    }

    if (input.intendedRole === "recruiter") {
      const recruiterProfileResult = await ensureRecruiterProfile(client, input);
      recruiterProfileCreated = recruiterProfileResult.recruiterProfileCreated;

      const organizationResult = await ensureRecruiterOrganization(client, input);
      organizationCreated = organizationResult.organizationCreated;
    }

    const userState = await getAppUserStateByUserId(client, input.userId);

    return {
      user: {
        id: input.userId,
        email: input.email,
        ...userState,
      },
      provisioning: {
        intendedRole: input.intendedRole,
        roleCreated: roleResult.roleCreated,
        candidateProfileCreated,
        recruiterProfileCreated,
        organizationCreated,
        wasCreated:
          roleResult.roleCreated ||
          candidateProfileCreated ||
          recruiterProfileCreated ||
          organizationCreated,
        nextStep: getNextStep(input.intendedRole, userState),
      },
    };
  });
}
