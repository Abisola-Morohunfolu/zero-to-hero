const API_BASE_URL = import.meta.env.VITE_API_URL ?? "http://localhost:4000";
async function getJson(path) {
    const response = await fetch(`${API_BASE_URL}${path}`);
    if (!response.ok) {
        throw new Error(`Request failed: ${response.status}`);
    }
    return (await response.json());
}
export function getBootstrap() {
    return getJson("/api/bootstrap");
}
export function getHealth() {
    return getJson("/health");
}
