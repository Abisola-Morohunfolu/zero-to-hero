import type { DatabaseExecutor } from "./client";
import type { AccountStatus, AppRole, OrganizationRole, RecruiterStatus } from "../types/auth";

type UserRoleRow = {
  role: AppRole;
  account_status: AccountStatus;
};

type CandidateProfileRow = {
  id: number;
  onboarding_status: string;
  visibility: string;
  verification_status: string;
};

type RecruiterProfileRow = {
  id: number;
};

type OrganizationMembershipRow = {
  organization_id: number;
  organization_name: string;
  recruiter_status: RecruiterStatus;
  organization_role: OrganizationRole;
};

export type AppAccessState = {
  platformRole: AppRole | null;
  accountStatus: AccountStatus | null;
};

export type AppUserState = AppAccessState & {
  candidateProfile: {
    id: number;
    onboardingStatus: string;
    visibility: string;
    verificationStatus: string;
  } | null;
  recruiterProfile: {
    id: number;
  } | null;
  organizations: Array<{
    id: number;
    name: string;
    recruiterStatus: RecruiterStatus;
    membershipRole: OrganizationRole;
  }>;
};

export async function getAppAccessStateByUserId(
  executor: DatabaseExecutor,
  userId: string,
): Promise<AppAccessState> {
  const result = await executor.query<UserRoleRow>(
    `
      select role, account_status
      from public.user_roles
      where user_id = $1
      limit 1
    `,
    [userId],
  );

  const row = result.rows[0];

  return {
    platformRole: row?.role ?? null,
    accountStatus: row?.account_status ?? null,
  };
}

export async function getAppUserStateByUserId(
  executor: DatabaseExecutor,
  userId: string,
): Promise<AppUserState> {
  const accessState = await getAppAccessStateByUserId(executor, userId);

  const [candidateProfileResult, recruiterProfileResult, organizationMembershipsResult] = await Promise.all([
    executor.query<CandidateProfileRow>(
      `
        select id, onboarding_status, visibility, verification_status
        from public.candidate_profiles
        where user_id = $1
        limit 1
      `,
      [userId],
    ),
    executor.query<RecruiterProfileRow>(
      `
        select id
        from public.recruiter_profiles
        where user_id = $1
        limit 1
      `,
      [userId],
    ),
    executor.query<OrganizationMembershipRow>(
      `
        select
          organizations.id as organization_id,
          organizations.name as organization_name,
          organizations.recruiter_status,
          organization_memberships.role as organization_role
        from public.organization_memberships
        inner join public.organizations
          on organizations.id = organization_memberships.organization_id
        where organization_memberships.user_id = $1
        order by organization_memberships.id asc
      `,
      [userId],
    ),
  ]);

  const candidateProfileRow = candidateProfileResult.rows[0];
  const recruiterProfileRow = recruiterProfileResult.rows[0];

  return {
    ...accessState,
    candidateProfile: candidateProfileRow
      ? {
          id: candidateProfileRow.id,
          onboardingStatus: candidateProfileRow.onboarding_status,
          visibility: candidateProfileRow.visibility,
          verificationStatus: candidateProfileRow.verification_status,
        }
      : null,
    recruiterProfile: recruiterProfileRow
      ? {
          id: recruiterProfileRow.id,
        }
      : null,
    organizations: organizationMembershipsResult.rows.map((row) => ({
      id: row.organization_id,
      name: row.organization_name,
      recruiterStatus: row.recruiter_status,
      membershipRole: row.organization_role,
    })),
  };
}
