export const APP_ROLES = ["candidate", "recruiter", "admin"] as const;
export const ACCOUNT_STATUSES = ["active", "suspended"] as const;
export const RECRUITER_STATUSES = ["pending_review", "approved", "rejected"] as const;
export const ORGANIZATION_ROLES = ["owner", "member"] as const;

export type AppRole = (typeof APP_ROLES)[number];
export type AccountStatus = (typeof ACCOUNT_STATUSES)[number];
export type RecruiterStatus = (typeof RECRUITER_STATUSES)[number];
export type OrganizationRole = (typeof ORGANIZATION_ROLES)[number];

export type AuthenticatedRequestContext = {
  accessToken: string;
  userId: string;
  email: string | null;
  appMetadata: Record<string, unknown>;
  userMetadata: Record<string, unknown>;
  platformRole: AppRole | null;
  accountStatus: AccountStatus | null;
  claims: Record<string, unknown>;
};

export function isAppRole(value: unknown): value is AppRole {
  return typeof value === "string" && APP_ROLES.includes(value as AppRole);
}

export function isAccountStatus(value: unknown): value is AccountStatus {
  return typeof value === "string" && ACCOUNT_STATUSES.includes(value as AccountStatus);
}

export function isRecruiterStatus(value: unknown): value is RecruiterStatus {
  return typeof value === "string" && RECRUITER_STATUSES.includes(value as RecruiterStatus);
}
