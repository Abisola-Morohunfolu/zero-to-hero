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
export type CandidateAssetType = "cv" | "intro_video";
export type CandidateAssetStatus = "uploaded" | "processing" | "failed" | "rejected";
export type CandidateOnboardingStepStatus = "not_started" | "completed" | "skipped";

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
  candidateAssets: CandidateProfileAsset[];
  candidateOnboardingSteps: {
    profileAssets: CandidateOnboardingStep;
  };
};

export type CandidateProfileAsset = {
  id: number;
  assetType: CandidateAssetType;
  bucketName: string;
  storagePath: string;
  originalFileName: string;
  mimeType: string;
  sizeBytes: number;
  assetStatus: CandidateAssetStatus;
  isActive: boolean;
  uploadedAt: string;
  createdAt: string;
  updatedAt: string;
};

export type CandidateOnboardingStep = {
  status: CandidateOnboardingStepStatus;
  completedAt: string | null;
  skippedAt: string | null;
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

export type CandidateAssetUploadUrlBody = {
  assetType: CandidateAssetType;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
};

export type CandidateAssetUploadUrlResponse = {
  upload: {
    bucketName: string;
    storagePath: string;
    signedUrl: string;
    token: string;
    originalFileName: string;
    mimeType: string;
    sizeBytes: number;
    maxSizeBytes: number;
    allowedMimeTypes: string[];
  };
};

export type RegisterCandidateAssetBody = {
  assetType: CandidateAssetType;
  bucketName: string;
  storagePath: string;
  originalFileName: string;
  mimeType: string;
  sizeBytes: number;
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

export async function requestCandidateAssetUploadUrl(accessToken: string, body: CandidateAssetUploadUrlBody) {
  const response = await apiClient.post<CandidateAssetUploadUrlResponse>("/api/candidate/assets/upload-url", body, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  return response.data;
}

export async function registerCandidateAsset(accessToken: string, body: RegisterCandidateAssetBody) {
  const response = await apiClient.post<CandidateProfileResponse>("/api/candidate/assets", body, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  return response.data;
}

export async function skipCandidateAssetsOnboardingStep(accessToken: string) {
  const response = await apiClient.post<CandidateProfileResponse>(
    "/api/candidate/onboarding/assets/skip",
    {},
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
  );

  return response.data;
}
