export const APP_ROLES = ["candidate", "recruiter", "admin"] as const;

export type AppRole = (typeof APP_ROLES)[number];

export type AuthenticatedRequestContext = {
  accessToken: string;
  userId: string;
  email: string | null;
  appMetadata: Record<string, unknown>;
  userMetadata: Record<string, unknown>;
  platformRole: AppRole | null;
  claims: Record<string, unknown>;
};

export function isAppRole(value: unknown): value is AppRole {
  return typeof value === "string" && APP_ROLES.includes(value as AppRole);
}
