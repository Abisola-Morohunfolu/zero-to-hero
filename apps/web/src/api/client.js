import axios from "axios";
export const apiClient = axios.create({
    baseURL: import.meta.env.VITE_API_URL ?? "http://localhost:4000",
});
apiClient.interceptors.response.use((response) => response, (error) => {
    if (axios.isAxiosError(error)) {
        const message = error.response?.data?.message?.trim() || error.message || "Request failed.";
        return Promise.reject(new Error(message));
    }
    return Promise.reject(error instanceof Error ? error : new Error("Request failed."));
});
