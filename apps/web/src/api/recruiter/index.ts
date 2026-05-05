import { apiClient } from "../client";

export type RequestRecruiterReviewBody = {
  note?: string;
};

export type RequestRecruiterReviewResponse = {
  organization: {
    id: number;
    name: string;
    recruiterStatus: "pending_review";
  };
  request: {
    requesterUserId: string;
    fromStatus: "rejected";
    toStatus: "pending_review";
    note: string | null;
    changed: boolean;
  };
  notificationsCreated: number;
};

export async function requestRecruiterOrganizationReview(
  accessToken: string,
  organizationId: number,
  body: RequestRecruiterReviewBody,
) {
  const response = await apiClient.post<RequestRecruiterReviewResponse>(
    `/api/recruiter/organizations/${organizationId}/request-review`,
    body,
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
  );

  return response.data;
}
