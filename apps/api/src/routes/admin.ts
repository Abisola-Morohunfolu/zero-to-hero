import { Router } from "express";

import { DatabaseConfigurationError } from "../db/client";
import { authenticateRequest } from "../middleware/authenticate-request";
import { requireRole } from "../middleware/require-role";
import { listOrganizationsForReview } from "../services/list-organizations-for-review";
import {
  OrganizationReviewNotFoundError,
  reviewOrganization,
  type ReviewOrganizationResult,
} from "../services/review-organization";
import { isRecruiterStatus } from "../types/auth";

export const adminRouter = Router();

type ReviewOrganizationRequestBody = {
  recruiterStatus: "pending_review" | "approved" | "rejected";
  note?: string;
};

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

function parseReviewOrganizationRequestBody(body: unknown): ReviewOrganizationRequestBody | null {
  if (!isRecord(body) || !isRecruiterStatus(body.recruiterStatus)) {
    return null;
  }

  return {
    recruiterStatus: body.recruiterStatus,
    note: readOptionalString(body.note),
  };
}

adminRouter.get("/organizations/recruiter-review-queue", authenticateRequest, requireRole("admin"), async (request, response) => {
  const recruiterStatusCandidate = request.query.recruiterStatus;
  const recruiterStatus =
    recruiterStatusCandidate === undefined
      ? "pending_review"
      : typeof recruiterStatusCandidate === "string" && isRecruiterStatus(recruiterStatusCandidate)
        ? recruiterStatusCandidate
        : null;

  if (!recruiterStatus) {
    response.status(400).json({
      error: "invalid_recruiter_status",
      message: "recruiterStatus must be one of pending_review, approved, or rejected.",
    });
    return;
  }

  try {
    const result = await listOrganizationsForReview({
      recruiterStatus,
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

    console.error("failed to load recruiter review queue", error);
    response.status(500).json({
      error: "recruiter_review_queue_failed",
      message: "The API failed while loading the recruiter review queue.",
    });
  }
});

adminRouter.patch(
  "/organizations/:organizationId/recruiter-status",
  authenticateRequest,
  requireRole("admin"),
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

    const parsedBody = parseReviewOrganizationRequestBody(request.body);

    if (!parsedBody) {
      response.status(400).json({
        error: "invalid_request_body",
        message:
          "Send a JSON body with recruiterStatus set to pending_review, approved, or rejected. note is optional.",
      });
      return;
    }

    try {
      const result: ReviewOrganizationResult = await reviewOrganization({
        organizationId,
        reviewerUserId: auth.userId,
        recruiterStatus: parsedBody.recruiterStatus,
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

      if (error instanceof OrganizationReviewNotFoundError) {
        response.status(404).json({
          error: "organization_not_found",
          message: error.message,
        });
        return;
      }

      console.error("failed to review recruiter organization", error);
      response.status(500).json({
        error: "organization_review_failed",
        message: "The API failed while updating recruiter organization review status.",
      });
    }
  },
);
