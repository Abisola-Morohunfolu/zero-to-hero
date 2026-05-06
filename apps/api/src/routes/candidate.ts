import { Router } from "express";

import { DatabaseConfigurationError } from "../db/client";
import { authenticateRequest } from "../middleware/authenticate-request";
import { requireRole } from "../middleware/require-role";
import {
  CandidateAssetStorageError,
  CandidateAssetValidationError,
  createCandidateAssetUploadUrlByUserId,
  getCandidateProfileWorkspaceByUserId,
  registerCandidateAssetByUserId,
  skipCandidateAssetsStepByUserId,
  type CandidateAssetRegistrationInput,
  type CandidateAssetUploadRequest,
} from "../services/candidate-assets";
import {
  updateCandidateProfileByUserId,
} from "../services/candidate-profile";
import {
  isCareerStage,
  isCandidateAssetType,
  isProfileVisibility,
  isWorkAuthorizationStatus,
  type CandidateAssetType,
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

type CandidateAssetUploadBody = CandidateAssetUploadRequest;

type CandidateAssetRegistrationBody = CandidateAssetRegistrationInput;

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

function readRequiredString(value: unknown) {
  if (typeof value !== "string") {
    return null;
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function readRequiredInteger(value: unknown) {
  return typeof value === "number" && Number.isInteger(value) ? value : null;
}

function readRequiredAssetType(value: unknown): CandidateAssetType | null {
  return isCandidateAssetType(value) ? value : null;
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

function parseCandidateAssetUploadBody(body: unknown): CandidateAssetUploadBody | null {
  if (!isRecord(body)) {
    return null;
  }

  const assetType = readRequiredAssetType(body.assetType);
  const fileName = readRequiredString(body.fileName);
  const mimeType = readRequiredString(body.mimeType);
  const sizeBytes = readRequiredInteger(body.sizeBytes);

  if (!assetType || !fileName || !mimeType || sizeBytes === null) {
    return null;
  }

  return {
    assetType,
    fileName,
    mimeType,
    sizeBytes,
  };
}

function parseCandidateAssetRegistrationBody(body: unknown): CandidateAssetRegistrationBody | null {
  if (!isRecord(body)) {
    return null;
  }

  const assetType = readRequiredAssetType(body.assetType);
  const bucketName = readRequiredString(body.bucketName);
  const storagePath = readRequiredString(body.storagePath);
  const originalFileName = readRequiredString(body.originalFileName);
  const mimeType = readRequiredString(body.mimeType);
  const sizeBytes = readRequiredInteger(body.sizeBytes);

  if (!assetType || !bucketName || !storagePath || !originalFileName || !mimeType || sizeBytes === null) {
    return null;
  }

  return {
    assetType,
    bucketName,
    storagePath,
    originalFileName,
    mimeType,
    sizeBytes,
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
    const workspace = await getCandidateProfileWorkspaceByUserId({
      userId: auth.userId,
      userMetadata: auth.userMetadata,
    });

    response.json(workspace);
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
    await updateCandidateProfileByUserId({
      userId: auth.userId,
      userMetadata: auth.userMetadata,
      ...parsedBody,
    });
    const workspace = await getCandidateProfileWorkspaceByUserId({
      userId: auth.userId,
      userMetadata: auth.userMetadata,
    });

    response.json(workspace);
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

candidateRouter.post("/assets/upload-url", authenticateRequest, requireRole("candidate"), async (request, response) => {
  const auth = request.auth;

  if (!auth) {
    response.status(500).json({
      error: "missing_auth_context",
      message: "Authentication completed but no auth context was attached to the request.",
    });
    return;
  }

  const parsedBody = parseCandidateAssetUploadBody(request.body);

  if (!parsedBody) {
    response.status(400).json({
      error: "invalid_request_body",
      message: "Send assetType, fileName, mimeType, and sizeBytes for the candidate asset upload.",
    });
    return;
  }

  try {
    const upload = await createCandidateAssetUploadUrlByUserId({
      userId: auth.userId,
      userMetadata: auth.userMetadata,
      ...parsedBody,
    });

    response.json({
      upload,
    });
  } catch (error) {
    if (error instanceof DatabaseConfigurationError) {
      response.status(503).json({
        error: "database_not_configured",
        message: "The API database connection is not configured.",
      });
      return;
    }

    if (error instanceof CandidateAssetValidationError) {
      response.status(400).json({
        error: "invalid_candidate_asset",
        message: error.message,
      });
      return;
    }

    if (error instanceof CandidateAssetStorageError) {
      response.status(503).json({
        error: "candidate_asset_storage_unavailable",
        message: error.message,
      });
      return;
    }

    console.error("failed to create candidate asset upload URL", error);
    response.status(500).json({
      error: "candidate_asset_upload_url_failed",
      message: "The API failed while preparing the candidate asset upload.",
    });
  }
});

candidateRouter.post("/assets", authenticateRequest, requireRole("candidate"), async (request, response) => {
  const auth = request.auth;

  if (!auth) {
    response.status(500).json({
      error: "missing_auth_context",
      message: "Authentication completed but no auth context was attached to the request.",
    });
    return;
  }

  const parsedBody = parseCandidateAssetRegistrationBody(request.body);

  if (!parsedBody) {
    response.status(400).json({
      error: "invalid_request_body",
      message: "Send assetType, bucketName, storagePath, originalFileName, mimeType, and sizeBytes for the uploaded asset.",
    });
    return;
  }

  try {
    const workspace = await registerCandidateAssetByUserId({
      userId: auth.userId,
      userMetadata: auth.userMetadata,
      ...parsedBody,
    });

    response.status(201).json(workspace);
  } catch (error) {
    if (error instanceof DatabaseConfigurationError) {
      response.status(503).json({
        error: "database_not_configured",
        message: "The API database connection is not configured.",
      });
      return;
    }

    if (error instanceof CandidateAssetValidationError) {
      response.status(400).json({
        error: "invalid_candidate_asset",
        message: error.message,
      });
      return;
    }

    console.error("failed to register candidate asset", error);
    response.status(500).json({
      error: "candidate_asset_registration_failed",
      message: "The API failed while saving the candidate asset metadata.",
    });
  }
});

candidateRouter.post("/onboarding/assets/skip", authenticateRequest, requireRole("candidate"), async (request, response) => {
  const auth = request.auth;

  if (!auth) {
    response.status(500).json({
      error: "missing_auth_context",
      message: "Authentication completed but no auth context was attached to the request.",
    });
    return;
  }

  try {
    const workspace = await skipCandidateAssetsStepByUserId({
      userId: auth.userId,
      userMetadata: auth.userMetadata,
    });

    response.json(workspace);
  } catch (error) {
    if (error instanceof DatabaseConfigurationError) {
      response.status(503).json({
        error: "database_not_configured",
        message: "The API database connection is not configured.",
      });
      return;
    }

    console.error("failed to skip candidate assets onboarding step", error);
    response.status(500).json({
      error: "candidate_assets_skip_failed",
      message: "The API failed while saving the candidate asset onboarding step.",
    });
  }
});
