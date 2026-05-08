# Deployment

## Recommended production shape

- `apps/web` deploys to Vercel.
- `apps/api` deploys to a Node host such as Render.
- Supabase remains the managed backend platform for Postgres, Auth, Storage, and schema migrations.

This is the cleanest fit for the current codebase because `apps/api` is a long-running Express server. Moving that runtime into Supabase would require rewriting it into Edge Functions, which run on the Deno-based Edge runtime rather than Node/Express.

## Frontend on Vercel

Create a Vercel project for `apps/web` and set the project root directory to `apps/web`.

Environment variables:

- `VITE_API_URL=https://your-api-domain.example.com`
- `VITE_SUPABASE_URL=https://<project-ref>.supabase.co`
- `VITE_SUPABASE_PUBLISHABLE_KEY=<supabase-publishable-key>`

Notes:

- [apps/web/vercel.json](/Users/mac/Documents/projects/zero-to-hero-mvp/apps/web/vercel.json) rewrites non-file routes to `index.html` so client-side routing works on direct page loads.
- If you want the frontend to live on your final domain, point the custom domain at the Vercel project and then add that exact origin to the API `CORS_ORIGIN` value.

## API on Render

The API is already wired for Render through [render.yaml](/Users/mac/Documents/projects/zero-to-hero-mvp/render.yaml).

Required environment variables:

- `CORS_ORIGIN=https://your-web-domain.example.com`
- `SUPABASE_URL=https://<project-ref>.supabase.co`
- `SUPABASE_PUBLISHABLE_KEY=<supabase-publishable-key>`
- `SUPABASE_SERVICE_ROLE_KEY=<supabase-service-role-key>`
- `DATABASE_URL=<supabase-session-pooler-or-direct-postgres-url>`
- `DATABASE_SSL_MODE=require`

Notes:

- `CORS_ORIGIN` supports comma-separated values, so you can include both your Vercel preview domain and your production domain if needed.
- Use bare origins in `CORS_ORIGIN`, for example `https://zero-to-hero-web.vercel.app`, not `https://zero-to-hero-web.vercel.app/`.
- Use the Supabase pooler or direct Postgres connection string depending on your network setup and query profile.
- Render is configured through [render.yaml](/Users/mac/Documents/projects/zero-to-hero-mvp/render.yaml) with `npm ci`, the API workspace build, and the `/health` HTTP check.
- Health check endpoint: `/health`

## Supabase deployment

The `supabase/` directory should be treated as deployable infrastructure:

- SQL migrations in `supabase/migrations`
- storage bucket changes declared by migrations
- local project settings in `supabase/config.toml`

Two deployment options:

1. Use the Supabase GitHub integration and point its working directory at `.`
2. Use the GitHub Actions workflow in [deploy-supabase.yml](/Users/mac/Documents/projects/zero-to-hero-mvp/.github/workflows/deploy-supabase.yml)

The workflow expects these repository secrets:

- `SUPABASE_ACCESS_TOKEN`
- `SUPABASE_DB_PASSWORD`
- `SUPABASE_PROJECT_REF`

## Production checklist

1. Create the production Supabase project.
2. Add production Auth redirect URLs in the Supabase dashboard.
3. Deploy the API and set its Supabase and database environment variables.
4. Deploy the Vercel frontend with the API URL and Supabase public values.
5. Set `CORS_ORIGIN` on the API to the deployed Vercel origin.
6. Push the `supabase/` migrations to production.
7. Verify signup, login, onboarding save, CV upload, and recruiter review flows.

## If you want fewer platforms later

There are two realistic follow-ups:

- Keep Vercel + Supabase + Render now, then selectively move small endpoints into Supabase Edge Functions later.
- Move the API to Vercel serverless functions after refactoring away from the current long-lived Express server shape.

For this repo today, Vercel + Supabase + Render is the lowest-risk deployment path.
