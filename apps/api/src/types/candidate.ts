export const PROFILE_ONBOARDING_STATUSES = ["not_started", "in_progress", "completed"] as const;
export const PROFILE_VISIBILITIES = ["private", "recruiters_only"] as const;
export const WORK_AUTHORIZATION_STATUSES = [
  "uk_citizen_or_settled",
  "student_visa",
  "graduate_visa",
  "skilled_worker_visa",
  "dependent_visa",
  "requires_sponsorship",
  "other",
] as const;
export const CAREER_STAGES = [
  "student",
  "graduate",
  "recent_migrant",
  "early_career_professional",
  "other",
] as const;
export const VERIFICATION_STATUSES = ["not_started", "pending_review", "approved", "rejected"] as const;

export type ProfileOnboardingStatus = (typeof PROFILE_ONBOARDING_STATUSES)[number];
export type ProfileVisibility = (typeof PROFILE_VISIBILITIES)[number];
export type WorkAuthorizationStatus = (typeof WORK_AUTHORIZATION_STATUSES)[number];
export type CareerStage = (typeof CAREER_STAGES)[number];
export type VerificationStatus = (typeof VERIFICATION_STATUSES)[number];

export function isProfileVisibility(value: unknown): value is ProfileVisibility {
  return typeof value === "string" && PROFILE_VISIBILITIES.includes(value as ProfileVisibility);
}

export function isWorkAuthorizationStatus(value: unknown): value is WorkAuthorizationStatus {
  return typeof value === "string" && WORK_AUTHORIZATION_STATUSES.includes(value as WorkAuthorizationStatus);
}

export function isCareerStage(value: unknown): value is CareerStage {
  return typeof value === "string" && CAREER_STAGES.includes(value as CareerStage);
}
