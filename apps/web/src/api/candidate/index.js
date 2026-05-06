import { apiClient } from "../client";
export async function getCandidateProfile(accessToken) {
    const response = await apiClient.get("/api/candidate/profile", {
        headers: {
            Authorization: `Bearer ${accessToken}`,
        },
    });
    return response.data;
}
export async function updateCandidateProfile(accessToken, body) {
    const response = await apiClient.patch("/api/candidate/profile", body, {
        headers: {
            Authorization: `Bearer ${accessToken}`,
        },
    });
    return response.data;
}
