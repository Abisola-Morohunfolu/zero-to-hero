import type {
  CandidateCareerStage,
  CandidateProfile,
  CandidateProfileAsset,
  CandidateProfileVisibility,
  CandidateWorkAuthorizationStatus,
} from "@/api/candidate";

export const workAuthorizationOptions: Array<{ value: CandidateWorkAuthorizationStatus; label: string }> = [
  { value: "uk_citizen_or_settled", label: "UK citizen or settled status" },
  { value: "student_visa", label: "Student visa" },
  { value: "graduate_visa", label: "Graduate visa" },
  { value: "skilled_worker_visa", label: "Skilled worker visa" },
  { value: "dependent_visa", label: "Dependent visa" },
  { value: "requires_sponsorship", label: "Requires sponsorship" },
  { value: "other", label: "Other" },
] as const;

export const careerStageOptions: Array<{ value: CandidateCareerStage; label: string }> = [
  { value: "student", label: "Student" },
  { value: "graduate", label: "Graduate" },
  { value: "recent_migrant", label: "Recent migrant" },
  { value: "early_career_professional", label: "Early-career professional" },
  { value: "other", label: "Other" },
] as const;

export const visibilityOptions: Array<{ value: CandidateProfileVisibility; label: string }> = [
  { value: "private", label: "Private for now" },
  { value: "recruiters_only", label: "Visible to recruiters" },
] as const;

export const completionFieldLabels = {
  firstName: "First name",
  lastName: "Last name",
  headline: "Headline",
  bio: "Professional summary",
  currentCity: "Current city",
  targetRole: "Target role",
  workAuthorizationStatus: "Work authorization",
  careerStage: "Career stage",
} as const;

export type CompletionFieldKey = keyof typeof completionFieldLabels;

export type CandidateProfileFormValues = {
  firstName: string;
  lastName: string;
  headline: string;
  bio: string;
  currentCity: string;
  targetRole: string;
  workAuthorizationStatus: CandidateWorkAuthorizationStatus | "";
  careerStage: CandidateCareerStage | "";
  visibility: CandidateProfileVisibility;
  isOpenToOpportunities: boolean;
};

export function buildFormValues(profile: CandidateProfile): CandidateProfileFormValues {
  return {
    firstName: profile.firstName ?? "",
    lastName: profile.lastName ?? "",
    headline: profile.headline ?? "",
    bio: profile.bio ?? "",
    currentCity: profile.currentCity ?? "",
    targetRole: profile.targetRole ?? "",
    workAuthorizationStatus: profile.workAuthorizationStatus ?? "",
    careerStage: profile.careerStage ?? "",
    visibility: profile.visibility,
    isOpenToOpportunities: profile.isOpenToOpportunities,
  };
}

export function hasText(value: string | null | undefined) {
  return typeof value === "string" && value.trim().length > 0;
}

export function getCompletionPreview(values: CandidateProfileFormValues, assets?: CandidateProfileAsset[]) {
  let completedFields = (
    [
      hasText(values.firstName),
      hasText(values.lastName),
      hasText(values.headline),
      hasText(values.bio),
      hasText(values.currentCity),
      hasText(values.targetRole),
      values.workAuthorizationStatus !== "",
      values.careerStage !== "",
    ] as const
  ).filter(Boolean).length;

  if (assets?.length) {
    completedFields += assets.filter((asset) => asset.isActive).length;
  }

  return {
    completedFields,
    totalFields: 10,
    percent: Math.round((completedFields / 10) * 100),
  };
}

export function getMissingProfileSignals(profile: CandidateProfile) {
  const missingFields: string[] = [];

  if (!hasText(profile.firstName)) {
    missingFields.push(completionFieldLabels.firstName);
  }

  if (!hasText(profile.lastName)) {
    missingFields.push(completionFieldLabels.lastName);
  }

  if (!hasText(profile.headline)) {
    missingFields.push(completionFieldLabels.headline);
  }

  if (!hasText(profile.bio)) {
    missingFields.push(completionFieldLabels.bio);
  }

  if (!hasText(profile.currentCity)) {
    missingFields.push(completionFieldLabels.currentCity);
  }

  if (!hasText(profile.targetRole)) {
    missingFields.push(completionFieldLabels.targetRole);
  }

  if (!profile.workAuthorizationStatus) {
    missingFields.push(completionFieldLabels.workAuthorizationStatus);
  }

  if (!profile.careerStage) {
    missingFields.push(completionFieldLabels.careerStage);
  }

  return missingFields;
}

export function buildPreviewProfile(
  profile: CandidateProfile | null,
  formValues: Partial<CandidateProfileFormValues>,
  completionPercent: number,
): CandidateProfile {
  return {
    id: profile?.id ?? 0,
    firstName: formValues.firstName ?? profile?.firstName ?? null,
    lastName: formValues.lastName ?? profile?.lastName ?? null,
    headline: formValues.headline ?? profile?.headline ?? null,
    bio: formValues.bio ?? profile?.bio ?? null,
    currentCity: formValues.currentCity ?? profile?.currentCity ?? null,
    targetRole: formValues.targetRole ?? profile?.targetRole ?? null,
    workAuthorizationStatus: (formValues.workAuthorizationStatus as CandidateWorkAuthorizationStatus) || null,
    careerStage: (formValues.careerStage as CandidateCareerStage) || null,
    onboardingStatus: profile?.onboardingStatus ?? "not_started",
    visibility: formValues.visibility ?? profile?.visibility ?? "private",
    profileCompletionPercent: completionPercent,
    readinessScore: completionPercent,
    isOpenToOpportunities: formValues.isOpenToOpportunities ?? profile?.isOpenToOpportunities ?? true,
    verificationStatus: profile?.verificationStatus ?? "not_started",
  };
}

export function formatVisibility(value: CandidateProfileVisibility) {
  return value === "recruiters_only" ? "Visible to recruiters" : "Private";
}

export function formatVerificationStatus(value: CandidateProfile["verificationStatus"]) {
  return value.replace(/_/g, " ");
}

export function formatWorkAuthorizationStatus(value: CandidateWorkAuthorizationStatus | null) {
  return workAuthorizationOptions.find((option) => option.value === value)?.label ?? "Not added";
}

export function formatCareerStage(value: CandidateCareerStage | null) {
  return careerStageOptions.find((option) => option.value === value)?.label ?? "Not added";
}
