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

export type AppUserResponse = {
  user: {
    id: string;
    email: string | null;
    platformRole: "candidate" | "recruiter" | "admin" | null;
    accountStatus: "active" | "suspended" | null;
    appMetadata: Record<string, unknown>;
    userMetadata: Record<string, unknown>;
  };
  candidateProfile: {
    id: number;
    onboardingStatus: string;
    visibility: string;
    verificationStatus: string;
  } | null;
  recruiterProfile: {
    id: number;
  } | null;
  organizations: Array<{
    id: number;
    name: string;
    recruiterStatus: "pending_review" | "approved" | "rejected";
    membershipRole: "owner" | "member";
  }>;
};

export type ProvisionRequestBody = {
  intendedRole: "candidate" | "recruiter";
  firstName?: string;
  lastName?: string;
  organizationName?: string;
};

export type ProvisionResponse = AppUserResponse & {
  provisioning: {
    intendedRole: "candidate" | "recruiter";
    roleCreated: boolean;
    candidateProfileCreated: boolean;
    recruiterProfileCreated: boolean;
    organizationCreated: boolean;
    wasCreated: boolean;
    nextStep: string;
  };
};

const API_BASE_URL = import.meta.env.VITE_API_URL ?? "http://localhost:4000";

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, init);

  if (!response.ok) {
    let message = `Request failed: ${response.status}`;

    try {
      const errorBody = (await response.json()) as { message?: string };

      if (typeof errorBody.message === "string" && errorBody.message.trim().length > 0) {
        message = errorBody.message;
      }
    } catch {
      // Ignore JSON parsing errors and keep the default message.
    }

    throw new Error(message);
  }

  return (await response.json()) as T;
}

export function getBootstrap() {
  return requestJson<BootstrapResponse>("/api/bootstrap");
}

export function getHealth() {
  return requestJson<HealthResponse>("/health");
}

export function getMe(accessToken: string) {
  return requestJson<AppUserResponse>("/api/auth/me", {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });
}

export function provisionUser(accessToken: string, body: ProvisionRequestBody) {
  return requestJson<ProvisionResponse>("/api/auth/provision", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
}
