import { apiClient } from "../client";

export type AppUserResponse = {
  user: {
    id: string;
    email: string | null;
    platformRole: "candidate" | "recruiter" | "admin" | null;
    accountStatus: "active" | "suspended" | null;
    appMetadata: Record<string, unknown>;
    userMetadata: Record<string, unknown>;
  };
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
    recruiterStatus: "pending_review" | "approved" | "rejected";
    membershipRole: "owner" | "member";
    latestReview: {
      reviewerUserId: string | null;
      fromStatus: "pending_review" | "approved" | "rejected" | null;
      toStatus: "pending_review" | "approved" | "rejected";
      note: string | null;
      createdAt: string;
    } | null;
  }>;
};

export type ProvisionRequestBody = {
  intendedRole: "candidate" | "recruiter";
  firstName?: string;
  lastName?: string;
  organizationName?: string;
};

export type ProvisionResponse = AppUserResponse & {
  provisioning: {
    intendedRole: "candidate" | "recruiter";
    roleCreated: boolean;
    candidateProfileCreated: boolean;
    recruiterProfileCreated: boolean;
    organizationCreated: boolean;
    wasCreated: boolean;
    nextStep: string;
  };
};

export async function getMe(accessToken: string) {
  const response = await apiClient.get<AppUserResponse>("/api/auth/me", {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  return response.data;
}

export async function provisionUser(accessToken: string, body: ProvisionRequestBody) {
  const response = await apiClient.post<ProvisionResponse>("/api/auth/provision", body, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  return response.data;
}
