import { Router } from "express";

import { getAppUserStateByUserId } from "../db/app-users";
import { DatabaseConfigurationError, getDatabase, isDatabaseConfigured } from "../db/client";
import { authenticateRequest } from "../middleware/authenticate-request";
import { requireRole } from "../middleware/require-role";
import {
  ProvisioningConflictError,
  ProvisioningForbiddenError,
  type ProvisionUserResult,
  provisionUser,
} from "../services/provision-user";
import type { AppRole, AuthenticatedRequestContext } from "../types/auth";

export const authRouter = Router();

type ProvisionRequestBody = {
  intendedRole: "candidate" | "recruiter";
  firstName?: string;
  lastName?: string;
  organizationName?: string;
};

type ProvisionableRole = Extract<AppRole, "candidate" | "recruiter">;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readOptionalString(value: unknown) {
  if (typeof value !== "string") {
    return undefined;
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function parseProvisionRequestBody(body: unknown): ProvisionRequestBody | null {
  if (!isRecord(body)) {
    return null;
  }

  const intendedRole = body.intendedRole;

  if (intendedRole !== "candidate" && intendedRole !== "recruiter") {
    return null;
  }

  return {
    intendedRole,
    firstName: readOptionalString(body.firstName),
    lastName: readOptionalString(body.lastName),
    organizationName: readOptionalString(body.organizationName),
  };
}

function isProvisionableRole(value: unknown): value is ProvisionableRole {
  return value === "candidate" || value === "recruiter";
}

function getProvisionableRoleFromMetadata(userMetadata: Record<string, unknown>) {
  return isProvisionableRole(userMetadata.intended_role) ? userMetadata.intended_role : null;
}

function buildMeResponse(
  auth: AuthenticatedRequestContext,
  userState: Awaited<ReturnType<typeof getAppUserStateByUserId>> | null,
) {
  return {
    user: {
      id: auth.userId,
      email: auth.email,
      platformRole: userState?.platformRole ?? auth.platformRole,
      accountStatus: userState?.accountStatus ?? auth.accountStatus,
      appMetadata: auth.appMetadata,
      userMetadata: auth.userMetadata,
    },
    candidateProfile: userState?.candidateProfile ?? null,
    recruiterProfile: userState?.recruiterProfile ?? null,
    organizations: userState?.organizations ?? [],
  };
}

authRouter.get("/me", authenticateRequest, async (request, response) => {
  const auth = request.auth;

  if (!auth) {
    response.status(500).json({
      error: "missing_auth_context",
      message: "Authentication completed but no auth context was attached to the request.",
    });
    return;
  }

  try {
    const userState = isDatabaseConfigured() ? await getAppUserStateByUserId(getDatabase(), auth.userId) : null;
    const intendedRole = getProvisionableRoleFromMetadata(auth.userMetadata);

    if (isDatabaseConfigured() && !userState?.platformRole && intendedRole) {
      const provisioningResult = await provisionUser({
        userId: auth.userId,
        email: auth.email,
        intendedRole,
        userMetadata: auth.userMetadata,
      });

      response.json(buildMeResponse(auth, provisioningResult.user));
      return;
    }

    response.json(buildMeResponse(auth, userState));
  } catch (error) {
    if (error instanceof DatabaseConfigurationError) {
      response.status(503).json({
        error: "database_not_configured",
        message: "The API database connection is not configured.",
      });
      return;
    }

    console.error("failed to load app user state", error);
    response.status(500).json({
      error: "app_user_state_failed",
      message: "The API failed while loading the current app user state.",
    });
  }
});

authRouter.post("/provision", authenticateRequest, async (request, response) => {
  const auth = request.auth;

  if (!auth) {
    response.status(500).json({
      error: "missing_auth_context",
      message: "Authentication completed but no auth context was attached to the request.",
    });
    return;
  }

  const parsedBody = parseProvisionRequestBody(request.body);

  if (!parsedBody) {
    response.status(400).json({
      error: "invalid_request_body",
      message:
        "Send a JSON body with intendedRole set to either 'candidate' or 'recruiter'. organizationName is optional for recruiter provisioning.",
    });
    return;
  }

  try {
    const result: ProvisionUserResult = await provisionUser({
      userId: auth.userId,
      email: auth.email,
      intendedRole: parsedBody.intendedRole,
      firstName: parsedBody.firstName,
      lastName: parsedBody.lastName,
      organizationName: parsedBody.organizationName,
      userMetadata: auth.userMetadata,
    });

    response.status(result.provisioning.wasCreated ? 201 : 200).json(result);
  } catch (error) {
    if (error instanceof DatabaseConfigurationError) {
      response.status(503).json({
        error: "database_not_configured",
        message: "The API database connection is not configured.",
      });
      return;
    }

    if (error instanceof ProvisioningConflictError) {
      response.status(409).json({
        error: "provisioning_conflict",
        message: error.message,
      });
      return;
    }

    if (error instanceof ProvisioningForbiddenError) {
      response.status(403).json({
        error: "provisioning_forbidden",
        message: error.message,
      });
      return;
    }

    console.error("failed to provision user", error);
    response.status(500).json({
      error: "provisioning_failed",
      message: "The API failed while provisioning the authenticated user.",
    });
  }
});

authRouter.get("/admin-check", authenticateRequest, requireRole("admin"), (_request, response) => {
  response.json({
    ok: true,
    message: "Admin authorization passed.",
  });
});
