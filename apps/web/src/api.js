const API_BASE_URL = import.meta.env.VITE_API_URL ?? "http://localhost:4000";
async function requestJson(path, init) {
    const response = await fetch(`${API_BASE_URL}${path}`, init);
    if (!response.ok) {
        let message = `Request failed: ${response.status}`;
        try {
            const errorBody = (await response.json());
            if (typeof errorBody.message === "string" && errorBody.message.trim().length > 0) {
                message = errorBody.message;
            }
        }
        catch {
            // Ignore JSON parsing errors and keep the default message.
        }
        throw new Error(message);
    }
    return (await response.json());
}
export function getBootstrap() {
    return requestJson("/api/bootstrap");
}
export function getHealth() {
    return requestJson("/health");
}
export function getMe(accessToken) {
    return requestJson("/api/auth/me", {
        headers: {
            Authorization: `Bearer ${accessToken}`,
        },
    });
}
export function provisionUser(accessToken, body) {
    return requestJson("/api/auth/provision", {
        method: "POST",
        headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
    });
}
