import type { NextFunction, Request, Response } from "express";

import type { AppRole } from "../types/auth";

export function requireRole(...roles: AppRole[]) {
  return (request: Request, response: Response, next: NextFunction) => {
    const role = request.auth?.platformRole;

    if (!request.auth) {
      response.status(401).json({
        error: "unauthenticated",
        message: "Authentication is required before authorization checks can run.",
      });
      return;
    }

    if (!role) {
      response.status(403).json({
        error: "missing_platform_role",
        message: "This account has not been assigned an application role yet.",
      });
      return;
    }

    if (request.auth.accountStatus === "suspended") {
      response.status(403).json({
        error: "account_suspended",
        message: "This account is suspended.",
      });
      return;
    }

    if (!roles.includes(role)) {
      response.status(403).json({
        error: "insufficient_role",
        message: `This endpoint requires one of: ${roles.join(", ")}.`,
      });
      return;
    }

    next();
  };
}
