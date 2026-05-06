import { Router } from "express";

import { DatabaseConfigurationError } from "../db/client";
import { authenticateRequest } from "../middleware/authenticate-request";
import { requireRole } from "../middleware/require-role";
import {
  getCandidateProfileByUserId,
  updateCandidateProfileByUserId,
} from "../services/candidate-profile";
import {
  isCareerStage,
  isProfileVisibility,
  isWorkAuthorizationStatus,
  type CareerStage,
  type ProfileVisibility,
  type WorkAuthorizationStatus,
} from "../types/candidate";

export const candidateRouter = Router();

type CandidateProfileUpdateBody = {
  firstName?: string | null;
  lastName?: string | null;
  headline?: string | null;
  bio?: string | null;
  currentCity?: string | null;
  targetRole?: string | null;
  workAuthorizationStatus?: WorkAuthorizationStatus | null;
  careerStage?: CareerStage | null;
  visibility?: ProfileVisibility;
  isOpenToOpportunities?: boolean;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readOptionalNullableString(value: unknown) {
  if (value === undefined) {
    return undefined;
  }

  if (value === null) {
    return null;
  }

  if (typeof value !== "string") {
    return undefined;
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function readOptionalBoolean(value: unknown) {
  return typeof value === "boolean" ? value : undefined;
}

function readOptionalWorkAuthorizationStatus(value: unknown) {
  if (value === undefined) {
    return { ok: true as const, value: undefined };
  }

  if (value === null || value === "") {
    return { ok: true as const, value: null };
  }

  if (!isWorkAuthorizationStatus(value)) {
    return { ok: false as const };
  }

  return { ok: true as const, value };
}

function readOptionalCareerStage(value: unknown) {
  if (value === undefined) {
    return { ok: true as const, value: undefined };
  }

  if (value === null || value === "") {
    return { ok: true as const, value: null };
  }

  if (!isCareerStage(value)) {
    return { ok: false as const };
  }

  return { ok: true as const, value };
}

function readOptionalVisibility(value: unknown) {
  if (value === undefined) {
    return { ok: true as const, value: undefined };
  }

  if (!isProfileVisibility(value)) {
    return { ok: false as const };
  }

  return { ok: true as const, value };
}

function parseCandidateProfileUpdateBody(body: unknown): CandidateProfileUpdateBody | null {
  if (!isRecord(body)) {
    return null;
  }

  const workAuthorizationStatus = readOptionalWorkAuthorizationStatus(body.workAuthorizationStatus);
  const careerStage = readOptionalCareerStage(body.careerStage);
  const visibility = readOptionalVisibility(body.visibility);

  if (!workAuthorizationStatus.ok || !careerStage.ok || !visibility.ok) {
    return null;
  }

  const isOpenToOpportunities = readOptionalBoolean(body.isOpenToOpportunities);

  if (body.isOpenToOpportunities !== undefined && isOpenToOpportunities === undefined) {
    return null;
  }

  return {
    firstName: readOptionalNullableString(body.firstName),
    lastName: readOptionalNullableString(body.lastName),
    headline: readOptionalNullableString(body.headline),
    bio: readOptionalNullableString(body.bio),
    currentCity: readOptionalNullableString(body.currentCity),
    targetRole: readOptionalNullableString(body.targetRole),
    workAuthorizationStatus: workAuthorizationStatus.value,
    careerStage: careerStage.value,
    visibility: visibility.value,
    isOpenToOpportunities,
  };
}

candidateRouter.get("/profile", authenticateRequest, requireRole("candidate"), async (request, response) => {
  const auth = request.auth;

  if (!auth) {
    response.status(500).json({
      error: "missing_auth_context",
      message: "Authentication completed but no auth context was attached to the request.",
    });
    return;
  }

  try {
    const candidateProfile = await getCandidateProfileByUserId({
      userId: auth.userId,
      userMetadata: auth.userMetadata,
    });

    response.json({
      candidateProfile,
    });
  } catch (error) {
    if (error instanceof DatabaseConfigurationError) {
      response.status(503).json({
        error: "database_not_configured",
        message: "The API database connection is not configured.",
      });
      return;
    }

    console.error("failed to load candidate profile", error);
    response.status(500).json({
      error: "candidate_profile_load_failed",
      message: "The API failed while loading the candidate profile.",
    });
  }
});

candidateRouter.patch("/profile", authenticateRequest, requireRole("candidate"), async (request, response) => {
  const auth = request.auth;

  if (!auth) {
    response.status(500).json({
      error: "missing_auth_context",
      message: "Authentication completed but no auth context was attached to the request.",
    });
    return;
  }

  const parsedBody = parseCandidateProfileUpdateBody(request.body);

  if (!parsedBody) {
    response.status(400).json({
      error: "invalid_request_body",
      message:
        "Send a JSON object with candidate profile fields. visibility, workAuthorizationStatus, and careerStage must use supported values.",
    });
    return;
  }

  try {
    const candidateProfile = await updateCandidateProfileByUserId({
      userId: auth.userId,
      userMetadata: auth.userMetadata,
      ...parsedBody,
    });

    response.json({
      candidateProfile,
    });
  } catch (error) {
    if (error instanceof DatabaseConfigurationError) {
      response.status(503).json({
        error: "database_not_configured",
        message: "The API database connection is not configured.",
      });
      return;
    }

    console.error("failed to update candidate profile", error);
    response.status(500).json({
      error: "candidate_profile_update_failed",
      message: "The API failed while updating the candidate profile.",
    });
  }
});
