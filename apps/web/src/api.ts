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

const API_BASE_URL = import.meta.env.VITE_API_URL ?? "http://localhost:4000";

async function getJson<T>(path: string): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`);

  if (!response.ok) {
    throw new Error(`Request failed: ${response.status}`);
  }

  return (await response.json()) as T;
}

export function getBootstrap() {
  return getJson<BootstrapResponse>("/api/bootstrap");
}

export function getHealth() {
  return getJson<HealthResponse>("/health");
}

