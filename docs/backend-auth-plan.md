# Backend Auth Build Plan

## Provider choice

Use Supabase Auth as the managed identity provider for the MVP.

Why this fits the current repo:

- It gives us managed identity plus managed Postgres, which this backend still needs.
- The current free plan supports two free projects and 50,000 monthly active users.
- It supports email/password, social auth, JWT-based API access, and Postgres-backed RBAC patterns.
- It avoids Clerk's production paywall for custom organization roles and avoids Firebase's tighter Spark-plan sign-in limits.

## Delivery phases

### Phase 1: Auth foundation

Goal: accept authenticated requests from Supabase and establish a real API boundary.

Tasks:

- Add the Supabase SDK to `apps/api`.
- Add API environment support for Supabase URL and keys.
- Add request authentication middleware that verifies Supabase access tokens.
- Add `GET /api/auth/me` so the frontend can verify the current signed-in user against the API.
- Add a simple admin-only route to prove role enforcement once roles are present.
- Add Render environment placeholders for Supabase.

Acceptance criteria:

- The API can verify a Supabase bearer token.
- Unauthenticated requests receive `401`.
- Misconfigured auth returns `503` instead of crashing the whole API.

### Phase 2: Application RBAC model

Goal: separate platform roles from identity and define who can do what.

Tasks:

- Create `app_role` enum: `candidate`, `recruiter`, `admin`.
- Create `recruiter_status` enum: `pending_review`, `approved`, `rejected`.
- Create `account_status` enum: `active`, `suspended`.
- Create `user_roles` table keyed to `auth.users`.
- Create `organizations` and `organization_memberships`.
- Create `candidate_profiles` and `recruiter_profiles` or company setup tables.
- Create `audit_logs` for approval and moderation events.

Acceptance criteria:

- Every app user has a server-controlled role source of truth.
- Recruiter access can be blocked until approval without changing identity providers.

### Phase 3: Token claims and role propagation

Goal: make role checks cheap and consistent.

Tasks:

- Add a Supabase `custom_access_token_hook` that copies the platform role into JWT `app_metadata`.
- Version the hook as SQL in the repo.
- Add a helper that reads `platform_role` from verified claims.
- Keep database lookup as the fallback for sensitive checks.

Acceptance criteria:

- A freshly issued access token includes the platform role.
- API middleware can read the role without trusting client-supplied metadata.

### Phase 4: User provisioning

Goal: turn a Supabase auth user into an app user with domain records.

Tasks:

- Add a backend bootstrap endpoint for first-login provisioning.
- Create candidate users with a candidate profile shell.
- Create recruiter users with an organization shell and `pending_review` status.
- Block public admin signup.
- Add idempotency so retries do not create duplicate records.

Acceptance criteria:

- A newly signed-up candidate gets a candidate profile shell.
- A newly signed-up recruiter gets a pending organization setup state.

### Phase 5: Frontend signup and login wiring

Goal: let the existing auth UI actually create accounts and sign users in.

Tasks:

- Add Supabase client setup in `apps/web`.
- Wire candidate and recruiter signup from `/auth`.
- Wire login from `/auth`.
- After sign-in, call `GET /api/auth/me` and route users into the correct onboarding path.
- Show pending-review state to recruiters who are not yet approved.

Acceptance criteria:

- Candidate signup works end to end.
- Recruiter signup works end to end and lands in a pending-review state.

### Phase 6: Authorization by feature area

Goal: enforce role and approval checks on real product endpoints.

Tasks:

- Candidate-only endpoints for onboarding, readiness, and applications.
- Recruiter-only endpoints for company setup, vacancies, shortlist, and pipeline.
- Recruiter approval guard before candidate-directory access.
- Admin-only endpoints for recruiter moderation and verification workflows.

Acceptance criteria:

- Candidate tokens cannot access recruiter/admin endpoints.
- Unapproved recruiters cannot access candidate search or publish jobs.

### Phase 7: Operations and hardening

Goal: make the auth system safe to operate in production.

Tasks:

- Enable email confirmation in Supabase.
- Configure redirect URLs for local and production environments.
- Set branded auth emails when ready.
- Configure auth rate limits and bot protection.
- Add structured logging around auth failures and provisioning.
- Document secret handling for Render and local development.

Acceptance criteria:

- Local, staging, and production environments can all authenticate safely.
- Secrets are not hardcoded in the repo or frontend bundle.

## Immediate next build steps

1. Finish Phase 1 in the repo.
2. Add the initial SQL schema for Phase 2.
3. Wire the frontend signup form to Supabase for candidate and recruiter signup.
