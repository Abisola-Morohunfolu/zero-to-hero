import { apiClient } from "../client";

export type CandidateWorkAuthorizationStatus =
  | "uk_citizen_or_settled"
  | "student_visa"
  | "graduate_visa"
  | "skilled_worker_visa"
  | "dependent_visa"
  | "requires_sponsorship"
  | "other";

export type CandidateCareerStage =
  | "student"
  | "graduate"
  | "recent_migrant"
  | "early_career_professional"
  | "other";

export type CandidateProfileVisibility = "private" | "recruiters_only";
export type CandidateProfileOnboardingStatus = "not_started" | "in_progress" | "completed";
export type CandidateVerificationStatus = "not_started" | "pending_review" | "approved" | "rejected";

export type CandidateProfile = {
  id: number;
  firstName: string | null;
  lastName: string | null;
  headline: string | null;
  bio: string | null;
  currentCity: string | null;
  targetRole: string | null;
  workAuthorizationStatus: CandidateWorkAuthorizationStatus | null;
  careerStage: CandidateCareerStage | null;
  onboardingStatus: CandidateProfileOnboardingStatus;
  visibility: CandidateProfileVisibility;
  profileCompletionPercent: number;
  readinessScore: number;
  isOpenToOpportunities: boolean;
  verificationStatus: CandidateVerificationStatus;
};

export type CandidateProfileResponse = {
  candidateProfile: CandidateProfile;
};

export type UpdateCandidateProfileBody = {
  firstName?: string | null;
  lastName?: string | null;
  headline?: string | null;
  bio?: string | null;
  currentCity?: string | null;
  targetRole?: string | null;
  workAuthorizationStatus?: CandidateWorkAuthorizationStatus | null;
  careerStage?: CandidateCareerStage | null;
  visibility?: CandidateProfileVisibility;
  isOpenToOpportunities?: boolean;
};

export async function getCandidateProfile(accessToken: string) {
  const response = await apiClient.get<CandidateProfileResponse>("/api/candidate/profile", {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  return response.data;
}

export async function updateCandidateProfile(accessToken: string, body: UpdateCandidateProfileBody) {
  const response = await apiClient.patch<CandidateProfileResponse>("/api/candidate/profile", body, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  return response.data;
}
