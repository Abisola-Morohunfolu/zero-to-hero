import { apiClient } from "./client";

export type BootstrapResponse = {
  product: {
    name: string;
    market: string;
    tagline: string;
    summary: string;
  };
  audiences: Array<{
    id: string;
    title: string;
    summary: string;
    highlights: string[];
    href: string;
  }>;
  phases: Array<{
    title: string;
    detail: string;
  }>;
  resources: Array<{
    title: string;
    description: string;
    readTime: string;
  }>;
};

export type HealthResponse = {
  service: string;
  status: string;
  timestamp: string;
  port: number;
};

export async function getBootstrap() {
  const response = await apiClient.get<BootstrapResponse>("/api/bootstrap");
  return response.data;
}

export async function getHealth() {
  const response = await apiClient.get<HealthResponse>("/health");
  return response.data;
}
