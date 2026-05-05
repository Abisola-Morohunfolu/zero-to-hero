import { apiClient } from "../client";
export async function requestRecruiterOrganizationReview(accessToken, organizationId, body) {
    const response = await apiClient.post(`/api/recruiter/organizations/${organizationId}/request-review`, body, {
        headers: {
            Authorization: `Bearer ${accessToken}`,
        },
    });
    return response.data;
}
