import "dotenv/config";

import cors from "cors";
import express from "express";

import { env } from "./config/env";
import { checkDatabaseHealth, isDatabaseConfigured } from "./db/client";
import { hasSupabaseAdminCredentials, isSupabaseConfigured } from "./lib/supabase";
import { adminRouter } from "./routes/admin";
import { authRouter } from "./routes/auth";
import { candidateRouter } from "./routes/candidate";
import { recruiterRouter } from "./routes/recruiter";

const app = express();
const port = env.port;
const allowedOrigins = env.allowedOrigins;

function normalizeOrigin(origin: string) {
  return origin.replace(/\/+$/, "");
}

app.use(express.json());
app.use(
  cors({
    origin(origin, callback) {
      const normalizedOrigin = origin ? normalizeOrigin(origin) : origin;

      if (!normalizedOrigin || allowedOrigins.length === 0 || allowedOrigins.includes(normalizedOrigin)) {
        callback(null, true);
        return;
      }

      callback(new Error(`Origin ${origin} is not allowed by CORS`));
    },
  }),
);

const bootstrap = {
  product: {
    name: "Zero to Hero",
    market: "United Kingdom",
    tagline: "Get settled, get ready, and get seen.",
    summary:
      "A career-readiness and opportunity platform for international students and early-career migrants entering the UK job market.",
  },
  audiences: [
    {
      id: "candidate",
      title: "Build confidence before you apply",
      summary: "Turn relocation steps, profile quality, and readiness tasks into recruiter-friendly trust signals.",
      highlights: ["Relocation checklists", "Readiness dashboard", "Student-friendly roles"],
      href: "/auth?role=candidate&mode=signup",
    },
    {
      id: "recruiter",
      title: "Hire candidates with clearer signals",
      summary: "Review structured profiles, readiness context, and shortlist workflows without screening blind.",
      highlights: ["Structured profiles", "Verification status", "Pipeline-ready shortlist flow"],
      href: "/auth?role=recruiter&mode=signup",
    },
  ],
  phases: [
    {
      title: "Get settled",
      detail: "Guide candidates through practical UK relocation tasks that usually slow momentum early.",
    },
    {
      title: "Get ready",
      detail: "Translate profile completion, CV quality, and checklist progress into visible next steps.",
    },
    {
      title: "Get seen",
      detail: "Give recruiters a faster way to review trust signals and shortlist relevant talent.",
    },
  ],
  resources: [
    {
      title: "How to write a UK-style CV",
      description: "A starting guide for candidates translating experience into a UK hiring context.",
      readTime: "6 min read",
    },
    {
      title: "What recruiters look for in early-career candidates",
      description: "Operational criteria that matter before shortlist and interview stages.",
      readTime: "4 min read",
    },
    {
      title: "Your first-week relocation checklist",
      description: "The essentials for accommodation, banking, transport, and setup.",
      readTime: "5 min read",
    },
  ],
};

app.get("/", (_request, response) => {
  response.json({
    service: "zero-to-hero-api",
    status: "ok",
    endpoints: [
      "/health",
      "/api/bootstrap",
      "/api/auth/me",
      "/api/candidate/profile",
      "/api/admin/organizations/recruiter-review-queue",
      "/api/admin/organizations/:organizationId/recruiter-status",
      "/api/recruiter/organizations/:organizationId/request-review",
    ],
  });
});

app.get("/health", (_request, response) => {
  const timestamp = new Date().toISOString();
  const authConfigured = isSupabaseConfigured();
  const adminConfigured = hasSupabaseAdminCredentials();
  const databaseConfigured = isDatabaseConfigured();

  if (!authConfigured || !adminConfigured || !databaseConfigured) {
    response.status(503).json({
      service: "zero-to-hero-api",
      status: "degraded",
      timestamp,
      port,
      checks: {
        supabaseAuth: authConfigured,
        supabaseAdmin: adminConfigured,
        database: databaseConfigured,
      },
    });
    return;
  }

  void checkDatabaseHealth()
    .then(() => {
      response.json({
        service: "zero-to-hero-api",
        status: "ok",
        timestamp,
        port,
        checks: {
          supabaseAuth: true,
          supabaseAdmin: true,
          database: true,
        },
      });
    })
    .catch((error) => {
      console.error("health check database probe failed", error);
      response.status(503).json({
        service: "zero-to-hero-api",
        status: "degraded",
        timestamp,
        port,
        checks: {
          supabaseAuth: true,
          supabaseAdmin: true,
          database: false,
        },
      });
    });
});

app.get("/api/bootstrap", (_request, response) => {
  response.json(bootstrap);
});

app.use("/api/auth", authRouter);
app.use("/api/candidate", candidateRouter);
app.use("/api/admin", adminRouter);
app.use("/api/recruiter", recruiterRouter);

app.listen(port, () => {
  console.log(`zero-to-hero-api listening on http://localhost:${port}`);
});
