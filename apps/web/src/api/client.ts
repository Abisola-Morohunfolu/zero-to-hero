import axios from "axios";

type ApiErrorBody = {
  message?: string;
};

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? "http://localhost:4000",
});

apiClient.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (axios.isAxiosError<ApiErrorBody>(error)) {
      const message = error.response?.data?.message?.trim() || error.message || "Request failed.";
      return Promise.reject(new Error(message));
    }

    return Promise.reject(error instanceof Error ? error : new Error("Request failed."));
  },
);
