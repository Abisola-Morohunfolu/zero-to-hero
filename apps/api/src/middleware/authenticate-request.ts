import type { NextFunction, Request, Response } from "express";

import { getSupabaseAuthClient, isSupabaseConfigured } from "../lib/supabase";
import { isAppRole } from "../types/auth";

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

function getPlatformRole(claims: Record<string, unknown>) {
  const appMetadata = isRecord(claims.app_metadata) ? claims.app_metadata : {};
  const roleCandidate = appMetadata.platform_role ?? appMetadata.role;

  return isAppRole(roleCandidate) ? roleCandidate : null;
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

    const claims = isRecord(data.claims) ? data.claims : {};
    const userId = typeof claims.sub === "string" ? claims.sub : null;

    if (!userId) {
      response.status(401).json({
        error: "invalid_access_token",
        message: "The verified token did not include a user identifier.",
      });
      return;
    }

    request.auth = {
      accessToken,
      userId,
      email: typeof claims.email === "string" ? claims.email : null,
      appMetadata: isRecord(claims.app_metadata) ? claims.app_metadata : {},
      userMetadata: isRecord(claims.user_metadata) ? claims.user_metadata : {},
      platformRole: getPlatformRole(claims),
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
