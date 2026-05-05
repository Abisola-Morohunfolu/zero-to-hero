import { Router } from "express";

import { DatabaseConfigurationError } from "../db/client";
import { authenticateRequest } from "../middleware/authenticate-request";
import { requireRole } from "../middleware/require-role";
import {
  OrganizationReviewRequestConflictError,
  OrganizationReviewRequestForbiddenError,
  OrganizationReviewRequestNotFoundError,
  requestOrganizationReview,
} from "../services/request-organization-review";

export const recruiterRouter = Router();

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

function parseOrganizationId(value: string) {
  const organizationId = Number.parseInt(value, 10);

  if (!Number.isInteger(organizationId) || organizationId <= 0) {
    return null;
  }

  return organizationId;
}

function parseRequestReviewBody(body: unknown) {
  if (!isRecord(body)) {
    return null;
  }

  return {
    note: readOptionalString(body.note),
  };
}

recruiterRouter.post(
  "/organizations/:organizationId/request-review",
  authenticateRequest,
  requireRole("recruiter"),
  async (request, response) => {
    const auth = request.auth;

    if (!auth) {
      response.status(500).json({
        error: "missing_auth_context",
        message: "Authentication completed but no auth context was attached to the request.",
      });
      return;
    }

    const organizationIdParam = request.params.organizationId;

    if (typeof organizationIdParam !== "string") {
      response.status(400).json({
        error: "invalid_organization_id",
        message: "organizationId must be a positive integer.",
      });
      return;
    }

    const organizationId = parseOrganizationId(organizationIdParam);

    if (!organizationId) {
      response.status(400).json({
        error: "invalid_organization_id",
        message: "organizationId must be a positive integer.",
      });
      return;
    }

    const parsedBody = parseRequestReviewBody(request.body);

    if (!parsedBody) {
      response.status(400).json({
        error: "invalid_request_body",
        message: "Send a JSON object. note is optional.",
      });
      return;
    }

    try {
      const result = await requestOrganizationReview({
        organizationId,
        requesterUserId: auth.userId,
        note: parsedBody.note,
      });

      response.json(result);
    } catch (error) {
      if (error instanceof DatabaseConfigurationError) {
        response.status(503).json({
          error: "database_not_configured",
          message: "The API database connection is not configured.",
        });
        return;
      }

      if (error instanceof OrganizationReviewRequestNotFoundError) {
        response.status(404).json({
          error: "organization_not_found",
          message: error.message,
        });
        return;
      }

      if (error instanceof OrganizationReviewRequestForbiddenError) {
        response.status(403).json({
          error: "organization_review_request_forbidden",
          message: error.message,
        });
        return;
      }

      if (error instanceof OrganizationReviewRequestConflictError) {
        response.status(409).json({
          error: "organization_review_request_conflict",
          message: error.message,
        });
        return;
      }

      console.error("failed to request recruiter review", error);
      response.status(500).json({
        error: "organization_review_request_failed",
        message: "The API failed while requesting another recruiter review.",
      });
    }
  },
);
