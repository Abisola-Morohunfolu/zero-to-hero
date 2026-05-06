const workAuthorizationOptions = [
  { value: "uk_citizen_or_settled", label: "UK citizen or settled status" },
  { value: "student_visa", label: "Student visa" },
  { value: "graduate_visa", label: "Graduate visa" },
  { value: "skilled_worker_visa", label: "Skilled worker visa" },
  { value: "dependent_visa", label: "Dependent visa" },
  { value: "requires_sponsorship", label: "Requires sponsorship" },
  { value: "other", label: "Other" }
];
const careerStageOptions = [
  { value: "student", label: "Student" },
  { value: "graduate", label: "Graduate" },
  { value: "recent_migrant", label: "Recent migrant" },
  { value: "early_career_professional", label: "Early-career professional" },
  { value: "other", label: "Other" }
];
const visibilityOptions = [
  { value: "private", label: "Private for now" },
  { value: "recruiters_only", label: "Visible to recruiters" }
];
const completionFieldLabels = {
  firstName: "First name",
  lastName: "Last name",
  headline: "Headline",
  bio: "Professional summary",
  currentCity: "Current city",
  targetRole: "Target role",
  workAuthorizationStatus: "Work authorization",
  careerStage: "Career stage"
};
function buildFormValues(profile) {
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
    isOpenToOpportunities: profile.isOpenToOpportunities
  };
}
function hasText(value) {
  return typeof value === "string" && value.trim().length > 0;
}
function getCompletionPreview(values) {
  const completedFields = [
    hasText(values.firstName),
    hasText(values.lastName),
    hasText(values.headline),
    hasText(values.bio),
    hasText(values.currentCity),
    hasText(values.targetRole),
    values.workAuthorizationStatus !== "",
    values.careerStage !== ""
  ].filter(Boolean).length;
  return {
    completedFields,
    totalFields: 8,
    percent: Math.round(completedFields / 8 * 100)
  };
}
function getMissingProfileSignals(profile) {
  const missingFields = [];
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
function buildPreviewProfile(profile, formValues, completionPercent) {
  return {
    id: profile?.id ?? 0,
    firstName: formValues.firstName ?? profile?.firstName ?? null,
    lastName: formValues.lastName ?? profile?.lastName ?? null,
    headline: formValues.headline ?? profile?.headline ?? null,
    bio: formValues.bio ?? profile?.bio ?? null,
    currentCity: formValues.currentCity ?? profile?.currentCity ?? null,
    targetRole: formValues.targetRole ?? profile?.targetRole ?? null,
    workAuthorizationStatus: formValues.workAuthorizationStatus || null,
    careerStage: formValues.careerStage || null,
    onboardingStatus: profile?.onboardingStatus ?? "not_started",
    visibility: formValues.visibility ?? profile?.visibility ?? "private",
    profileCompletionPercent: completionPercent,
    readinessScore: completionPercent,
    isOpenToOpportunities: formValues.isOpenToOpportunities ?? profile?.isOpenToOpportunities ?? true,
    verificationStatus: profile?.verificationStatus ?? "not_started"
  };
}
function formatVisibility(value) {
  return value === "recruiters_only" ? "Visible to recruiters" : "Private";
}
function formatVerificationStatus(value) {
  return value.replace(/_/g, " ");
}
function formatWorkAuthorizationStatus(value) {
  return workAuthorizationOptions.find((option) => option.value === value)?.label ?? "Not added";
}
function formatCareerStage(value) {
  return careerStageOptions.find((option) => option.value === value)?.label ?? "Not added";
}
export {
  buildFormValues,
  buildPreviewProfile,
  careerStageOptions,
  completionFieldLabels,
  formatCareerStage,
  formatVerificationStatus,
  formatVisibility,
  formatWorkAuthorizationStatus,
  getCompletionPreview,
  getMissingProfileSignals,
  hasText,
  visibilityOptions,
  workAuthorizationOptions
};
