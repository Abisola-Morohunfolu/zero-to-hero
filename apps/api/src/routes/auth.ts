import { Router } from "express";

import { authenticateRequest } from "../middleware/authenticate-request";
import { requireRole } from "../middleware/require-role";

export const authRouter = Router();

authRouter.get("/me", authenticateRequest, (request, response) => {
  const auth = request.auth;

  if (!auth) {
    response.status(500).json({
      error: "missing_auth_context",
      message: "Authentication completed but no auth context was attached to the request.",
    });
    return;
  }

  response.json({
    user: {
      id: auth.userId,
      email: auth.email,
      platformRole: auth.platformRole,
      appMetadata: auth.appMetadata,
      userMetadata: auth.userMetadata,
    },
  });
});

authRouter.get("/admin-check", authenticateRequest, requireRole("admin"), (_request, response) => {
  response.json({
    ok: true,
    message: "Admin authorization passed.",
  });
});
