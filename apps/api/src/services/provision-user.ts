import { asc, eq } from "drizzle-orm";

import { getAppUserStateByUserId, type AppUserState } from "../db/app-users";
import { type DatabaseTransaction, withDatabaseTransaction } from "../db/client";
import {
  candidateProfiles,
  organizationMemberships,
  organizations,
  recruiterProfiles,
  userRoles,
} from "../db/schema";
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

async function ensureUserRole(tx: DatabaseTransaction, userId: string, intendedRole: ProvisionableRole) {
  const [existingRole] = await tx
    .select({
      role: userRoles.role,
      accountStatus: userRoles.accountStatus,
    })
    .from(userRoles)
    .where(eq(userRoles.userId, userId))
    .limit(1);

  if (!existingRole) {
    await tx.insert(userRoles).values({
      userId,
      role: intendedRole,
    });

    return {
      roleCreated: true,
    };
  }

  if (existingRole.accountStatus === "suspended") {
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

async function ensureCandidateProfile(tx: DatabaseTransaction, input: ProvisionUserInput) {
  const [existingProfile] = await tx
    .select({
      id: candidateProfiles.id,
    })
    .from(candidateProfiles)
    .where(eq(candidateProfiles.userId, input.userId))
    .limit(1);

  if (existingProfile) {
    return {
      candidateProfileCreated: false,
    };
  }

  await tx.insert(candidateProfiles).values({
    userId: input.userId,
    firstName: resolveFirstName(input) ?? null,
    lastName: resolveLastName(input) ?? null,
  });

  return {
    candidateProfileCreated: true,
  };
}

async function ensureRecruiterProfile(tx: DatabaseTransaction, input: ProvisionUserInput) {
  const [existingProfile] = await tx
    .select({
      id: recruiterProfiles.id,
    })
    .from(recruiterProfiles)
    .where(eq(recruiterProfiles.userId, input.userId))
    .limit(1);

  if (existingProfile) {
    return {
      recruiterProfileCreated: false,
    };
  }

  await tx.insert(recruiterProfiles).values({
    userId: input.userId,
    firstName: resolveFirstName(input) ?? null,
    lastName: resolveLastName(input) ?? null,
  });

  return {
    recruiterProfileCreated: true,
  };
}

async function ensureRecruiterOrganization(tx: DatabaseTransaction, input: ProvisionUserInput) {
  const [existingMembership] = await tx
    .select({
      organizationId: organizationMemberships.organizationId,
    })
    .from(organizationMemberships)
    .where(eq(organizationMemberships.userId, input.userId))
    .orderBy(asc(organizationMemberships.id))
    .limit(1);

  if (existingMembership) {
    return {
      organizationCreated: false,
    };
  }

  const [organization] = await tx
    .insert(organizations)
    .values({
      name: resolveOrganizationName(input),
      createdByUserId: input.userId,
    })
    .returning({
      id: organizations.id,
    });

  if (!organization) {
    throw new Error("Failed to create recruiter organization.");
  }

  await tx.insert(organizationMemberships).values({
    organizationId: organization.id,
    userId: input.userId,
    role: "owner",
  });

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
