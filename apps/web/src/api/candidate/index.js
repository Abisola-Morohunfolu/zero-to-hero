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
export async function requestCandidateAssetUploadUrl(accessToken, body) {
    const response = await apiClient.post("/api/candidate/assets/upload-url", body, {
        headers: {
            Authorization: `Bearer ${accessToken}`,
        },
    });
    return response.data;
}
export async function registerCandidateAsset(accessToken, body) {
    const response = await apiClient.post("/api/candidate/assets", body, {
        headers: {
            Authorization: `Bearer ${accessToken}`,
        },
    });
    return response.data;
}
export async function skipCandidateAssetsOnboardingStep(accessToken) {
    const response = await apiClient.post("/api/candidate/onboarding/assets/skip", {}, {
        headers: {
            Authorization: `Bearer ${accessToken}`,
        },
    });
    return response.data;
}
