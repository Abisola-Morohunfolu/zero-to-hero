# Database Schema Overview

These migrations define the first full backend foundation for the MVP.

## Migration inventory

- `202604290001_initial_auth_rbac.sql`
  - Base enums and tables for `user_roles`, `organizations`, and `organization_memberships`
- `202604300002_candidate_profiles.sql`
  - Candidate profile, education, experience, skills, documents, and verification submissions
- `202604300003_recruiter_and_jobs.sql`
  - Recruiter profiles, organization profiles, and job posts
- `202604300004_applications_and_pipeline.sql`
  - Saved jobs, applications, application history, pipeline entries, and recruiter notes
- `202604300005_operations.sql`
  - Notifications, recruiter review events, candidate verification events, and audit logs
- `202604300006_auth_hook.sql`
  - Supabase custom access token hook that injects app role and account status into JWT claims
- `202605060007_auth_user_provisioning.sql`
  - Auth/user provisioning support for routing signed-in users into candidate or recruiter setup
- `202605060008_candidate_assets.sql`
  - Private candidate asset metadata, optional onboarding-step state, and the `candidate-assets` storage bucket

## Key technical decisions

### 1. Managed identity is separate from app authorization

`auth.users` remains the source of truth for identity.

App tables like `user_roles`, `candidate_profiles`, and `recruiter_profiles` reference `auth.users(id)` rather than duplicating auth state. This keeps authentication owned by Supabase while the product still controls roles, approvals, and profile data.

### 2. Role data is server-controlled

Platform roles are stored in `public.user_roles`, not trusted from frontend-provided metadata.

The JWT hook mirrors this state into token claims for fast API checks, but the database row remains the source of truth.

### 3. Candidate and recruiter data are modeled separately

The product has different workflows for candidates and recruiters, so role-specific tables stay separate:

- `candidate_profiles`
- `recruiter_profiles`
- `organizations`
- `organization_memberships`

This avoids a single sparse `users` table full of nullable columns that belong to different personas.

### 4. Company data is organization-scoped, not user-scoped

Recruiter access is tied to organizations so multiple recruiter users can belong to the same company.

This is important for future growth because approvals, jobs, notes, and pipeline activity belong to the company, not just the individual account that created them.

### 5. Core workflow tables are normalized where filtering matters

Education, experience, skills, applications, and pipeline history are all separate child tables. That makes it easier to:

- query candidate completeness
- filter candidates by skills
- track stage history
- avoid rewriting large JSON blobs on every small edit

Long-form content like bios, job descriptions, requirements, and notes remain text columns because they are edited as documents rather than filtered heavily.

### 6. Files are represented as metadata only

`candidate_documents` and `candidate_profile_assets` store bucket/path metadata instead of file binaries.

This assumes CVs, intro videos, and verification files will live in Supabase Storage or another object store, which is the right fit for a web product.

### 7. Approval and verification workflows are explicit

Recruiter approval and candidate verification are represented with dedicated status enums and event tables.

That gives the API a stable place to enforce moderation rules and preserve history without overloading generic audit logs.

### 8. Timestamps and update triggers are standardized

Mutable tables use `created_at`, `updated_at`, and the shared `set_updated_at()` trigger function.

This keeps auditing and debugging consistent across the schema.

### 9. RLS is intentionally deferred

These migrations do not add Row Level Security policies yet.

That is deliberate because the current architecture is a custom Express API in front of the database. If the frontend later reads or writes database tables directly through Supabase, RLS should be added before exposing those tables.
