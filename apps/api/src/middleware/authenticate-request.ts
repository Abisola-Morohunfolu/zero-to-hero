import type { NextFunction, Request, Response } from "express";

import { getAppAccessStateByUserId } from "../db/app-users";
import { getDatabase, isDatabaseConfigured } from "../db/client";
import { getSupabaseAuthClient, isSupabaseConfigured } from "../lib/supabase";
import { isAccountStatus, isAppRole } from "../types/auth";

function extractBearerToken(authorizationHeader: string | undefined) {
  if (!authorizationHeader) {
    return null;
  }

  const [scheme, token] = authorizationHeader.split(" ");

  if (scheme !== "Bearer" || !token) {
    return null;
  }

  return token;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isMissingRelationError(error: unknown) {
  if (!isRecord(error)) {
    return false;
  }

  const directCode = error.code;
  const cause = isRecord(error.cause) ? error.cause : null;
  const causeCode = cause?.code;

  return directCode === "42P01" || causeCode === "42P01";
}

function getPlatformRole(claims: Record<string, unknown>) {
  const appMetadata = isRecord(claims.app_metadata) ? claims.app_metadata : {};
  const roleCandidate = appMetadata.platform_role ?? appMetadata.role;

  return isAppRole(roleCandidate) ? roleCandidate : null;
}

function getAccountStatus(claims: Record<string, unknown>) {
  const appMetadata = isRecord(claims.app_metadata) ? claims.app_metadata : {};
  const statusCandidate = appMetadata.account_status;

  return isAccountStatus(statusCandidate) ? statusCandidate : null;
}

export async function authenticateRequest(request: Request, response: Response, next: NextFunction) {
  if (!isSupabaseConfigured()) {
    response.status(503).json({
      error: "auth_not_configured",
      message: "Supabase auth environment variables are missing on the API.",
    });
    return;
  }

  const accessToken = extractBearerToken(request.header("authorization"));

  if (!accessToken) {
    response.status(401).json({
      error: "missing_bearer_token",
      message: "Send a Supabase access token in the Authorization header.",
    });
    return;
  }

  try {
    const { data, error } = await getSupabaseAuthClient().auth.getClaims(accessToken);

    if (error || !data?.claims) {
      response.status(401).json({
        error: "invalid_access_token",
        message: "The supplied Supabase access token could not be verified.",
      });
      return;
    }

    const claims: Record<string, unknown> = isRecord(data.claims) ? data.claims : {};
    const userId = typeof claims.sub === "string" ? claims.sub : null;

    if (!userId) {
      response.status(401).json({
        error: "invalid_access_token",
        message: "The verified token did not include a user identifier.",
      });
      return;
    }

    let platformRole = getPlatformRole(claims);
    let accountStatus = getAccountStatus(claims);

    if (isDatabaseConfigured() && (!platformRole || !accountStatus)) {
      try {
        const accessState = await getAppAccessStateByUserId(getDatabase(), userId);
        platformRole = accessState.platformRole ?? platformRole;
        accountStatus = accessState.accountStatus ?? accountStatus;
      } catch (error) {
        if (isMissingRelationError(error)) {
          response.status(503).json({
            error: "database_schema_not_applied",
            message: "The API database schema is missing. Apply the Supabase migrations before using authenticated endpoints.",
          });
          return;
        }

        console.error("database auth context resolution failed", error);
        response.status(500).json({
          error: "auth_context_resolution_failed",
          message: "The API failed while resolving the application role for the authenticated user.",
        });
        return;
      }
    }

    request.auth = {
      accessToken,
      userId,
      email: typeof claims.email === "string" ? claims.email : null,
      appMetadata: isRecord(claims.app_metadata) ? claims.app_metadata : {},
      userMetadata: isRecord(claims.user_metadata) ? claims.user_metadata : {},
      platformRole,
      accountStatus,
      claims,
    };

    next();
  } catch (error) {
    console.error("supabase auth verification failed", error);
    response.status(500).json({
      error: "auth_verification_failed",
      message: "The API failed while verifying the Supabase access token.",
    });
  }
}
