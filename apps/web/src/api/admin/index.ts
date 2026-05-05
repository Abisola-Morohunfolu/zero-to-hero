import { apiClient } from "../client";

export type RecruiterStatus = "pending_review" | "approved" | "rejected";

export type RecruiterReviewQueueResponse = {
  recruiterStatusFilter: RecruiterStatus | null;
  organizations: Array<{
    id: number;
    name: string;
    recruiterStatus: RecruiterStatus;
    createdAt: string;
    createdByUserId: string | null;
    memberCount: number;
    primaryContact: {
      userId: string;
      firstName: string | null;
      lastName: string | null;
      membershipRole: "owner" | "member";
    } | null;
    latestReview: {
      reviewerUserId: string | null;
      fromStatus: RecruiterStatus | null;
      toStatus: RecruiterStatus;
      note: string | null;
      createdAt: string;
    } | null;
  }>;
};

export type ReviewOrganizationRequestBody = {
  recruiterStatus: RecruiterStatus;
  note?: string;
};

export type ReviewOrganizationResponse = {
  organization: {
    id: number;
    name: string;
    recruiterStatus: RecruiterStatus;
  };
  review: {
    reviewerUserId: string;
    fromStatus: RecruiterStatus;
    toStatus: RecruiterStatus;
    note: string | null;
    changed: boolean;
  };
  notificationsCreated: number;
};

export async function getRecruiterReviewQueue(accessToken: string, recruiterStatus: RecruiterStatus = "pending_review") {
  const response = await apiClient.get<RecruiterReviewQueueResponse>("/api/admin/organizations/recruiter-review-queue", {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    params: {
      recruiterStatus,
    },
  });

  return response.data;
}

export async function reviewRecruiterOrganization(
  accessToken: string,
  organizationId: number,
  body: ReviewOrganizationRequestBody,
) {
  const response = await apiClient.patch<ReviewOrganizationResponse>(
    `/api/admin/organizations/${organizationId}/recruiter-status`,
    body,
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
  );

  return response.data;
}
