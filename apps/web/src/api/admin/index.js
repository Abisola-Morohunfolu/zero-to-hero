import { apiClient } from "../client";
export async function getRecruiterReviewQueue(accessToken, recruiterStatus = "pending_review") {
    const response = await apiClient.get("/api/admin/organizations/recruiter-review-queue", {
        headers: {
            Authorization: `Bearer ${accessToken}`,
        },
        params: {
            recruiterStatus,
        },
    });
    return response.data;
}
export async function reviewRecruiterOrganization(accessToken, organizationId, body) {
    const response = await apiClient.patch(`/api/admin/organizations/${organizationId}/recruiter-status`, body, {
        headers: {
            Authorization: `Bearer ${accessToken}`,
        },
    });
    return response.data;
}
