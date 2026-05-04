import { apiClient } from "../client";
export async function getMe(accessToken) {
    const response = await apiClient.get("/api/auth/me", {
        headers: {
            Authorization: `Bearer ${accessToken}`,
        },
    });
    return response.data;
}
export async function provisionUser(accessToken, body) {
    const response = await apiClient.post("/api/auth/provision", body, {
        headers: {
            Authorization: `Bearer ${accessToken}`,
        },
    });
    return response.data;
}
