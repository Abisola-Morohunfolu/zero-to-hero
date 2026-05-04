import { apiClient } from "./client";
export async function getBootstrap() {
    const response = await apiClient.get("/api/bootstrap");
    return response.data;
}
export async function getHealth() {
    const response = await apiClient.get("/health");
    return response.data;
}
