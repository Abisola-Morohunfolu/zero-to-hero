# Zero to Hero MVP

This workspace now has two layers:

- product and design docs for the MVP
- an initial `npm` workspace monorepo with a TanStack frontend and an Express backend

## Monorepo structure

- `apps/web`: Vite + React + TanStack Router + TanStack Query
- `apps/api`: Express + Node.js + TypeScript API
- `docs`: product, scope, and design references
- `prototype`: original static prototype used before the app scaffold
- `render.yaml`: Render blueprint for the backend service

## Local development

1. Install dependencies:

```bash
npm install
```

2. Start both apps:

```bash
npm run dev
```

3. Open:

- frontend: `http://localhost:3000`
- backend: `http://localhost:4000`

## Useful scripts

- `npm run dev`: run web and API together
- `npm run dev:web`: run only the frontend
- `npm run dev:api`: run only the backend
- `npm run build`: build every workspace package
- `npm run typecheck`: run TypeScript checks across the repo

## Environment

- Frontend example: [apps/web/.env.example](/Users/mac/Documents/projects/zero-to-hero-mvp/apps/web/.env.example)
- Backend example: [apps/api/.env.example](/Users/mac/Documents/projects/zero-to-hero-mvp/apps/api/.env.example)

The web app defaults to `http://localhost:4000` for the API during local development.

## Deployment

Recommended production shape:

- `apps/web` on Vercel
- `apps/api` on Render
- Supabase for Postgres, Auth, Storage, and migrations

The repo includes [render.yaml](/Users/mac/Documents/projects/zero-to-hero-mvp/render.yaml) for the API and [apps/web/vercel.json](/Users/mac/Documents/projects/zero-to-hero-mvp/apps/web/vercel.json) for SPA routing on Vercel.

Deployment steps and environment variables are documented in [docs/deployment.md](/Users/mac/Documents/projects/zero-to-hero-mvp/docs/deployment.md).

## Product references

- `docs/product-strategy.md`: positioning and phased delivery
- `docs/discovery-questions.md`: stakeholder and user interview prompts
- `docs/mvp-scope-and-screens.md`: MVP flows, features, and screen inventory
- `docs/design.md`: visual and conversion direction for public pages
- `prototype/index.html`: static prototype from the planning phase

## Framing assumptions

- Primary launch market is the UK.
- Primary candidate audience is international students and early-career migrants.
- Primary recruiter audience is UK employers hiring early-career talent.
- MVP focuses on structure, trust, and operational simplicity before advanced automation.
