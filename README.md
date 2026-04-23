# AutoDev Boilerplate Engine

This is the project that helps you generate, test, and maintain full-stack boilerplates with confidence. It includes a production-ready MERN monorepo with a layered backend architecture, shared validation schemas/types, and a React + Vite frontend.

Production-ready MERN monorepo with a layered backend (controller -> service -> repository), shared schemas/types, and a React + Vite frontend.

## Documentation Index

- API reference: docs/API.md
- Architecture notes: docs/architecture.md
- QA guide: docs/QA.md
- OpenAPI spec (Swagger): docs/openapi.yaml

## Tech Stack

- Backend: Node.js, Express, TypeScript, MongoDB, Mongoose, Zod
- Frontend: React, Vite, TypeScript, TailwindCSS
- Shared package: reusable Zod schemas and TypeScript types
- Quality tooling: ESLint, Prettier, Husky, Jest, Supertest, React Testing Library
- Workspace manager: pnpm workspaces

## Monorepo Structure

```text
apps/
	api/        Express API
	web/        React frontend
packages/
	shared/     Shared schemas and types
scripts/      Workspace scripts (including Husky bootstrap)
```

## Setup Guide

### 1. Prerequisites

- Node.js 20+
- pnpm 10+
- MongoDB 6+ (local or hosted)

### 2. Install dependencies

```bash
pnpm install
```

### 3. Configure environment variables

Create `apps/api/.env`:

```env
NODE_ENV=development
PORT=4000
MONGODB_URI=mongodb://127.0.0.1:27017/autodev
CORS_ORIGIN=http://localhost:5173
GEMINI_API_KEY=your-gemini-api-key-here
```

**Note:** `GEMINI_API_KEY` is optional. If not provided, boilerplate generation will use built-in fallback templates. To enable AI-powered code generation:

1. Get a free API key from [Google AI Studio](https://aistudio.google.com/apikey)
2. Add it to your `.env` file

Create `apps/web/.env`:

```env
VITE_API_BASE_URL=http://localhost:4000/api
```

Important: the current frontend API client uses a runtime global fallback (`globalThis.__VITE_API_BASE_URL__`) and defaults to `http://localhost:4000/api`.

### 4. Start development services

```bash
pnpm dev
```

This runs:

- API on `http://localhost:4000`
- Web app on Vite default dev server (`http://localhost:5173`)

## Build, Lint, and Test

Run from repository root:

```bash
pnpm build
pnpm lint
pnpm test
```

Workspace-specific examples:

```bash
pnpm --filter @autodev/api dev
pnpm --filter @autodev/web dev
pnpm --filter @autodev/shared build
```

## Module Explanations

### apps/api

- `src/controllers`: parse request inputs and shape HTTP responses
- `src/services`: business logic and domain-level behavior
- `src/repositories`: MongoDB data access via Mongoose
- `src/schemas`: request validation with Zod
- `src/middleware`: not-found and centralized error handling
- `src/config`: environment parsing and database lifecycle

### apps/web

- `src/services/apiClient.ts`: centralized API access layer
- `src/App.tsx`: main UI state machine (loading, ready, error)
- `src/types`: frontend domain contracts

### packages/shared

- `src/schemas`: shared Zod validation schemas
- `src/types`: shared domain interfaces

## Operational Constraints

- Enforce layered backend flow: controller -> service -> repository
- Keep API calls behind the frontend client abstraction
- Keep validation in Zod and surface failures through centralized error middleware
- Keep shared contracts in `packages/shared` for cross-workspace reuse
- Use pnpm scripts for workspace consistency

## Production Readiness Notes

- Security middleware enabled (`helmet`, `cors`) and request logging via `morgan`
- Centralized error responses for validation, application errors, and unknown failures
- Monorepo-level lint/test/build scripts for CI integration
- Existing tests cover API CRUD behavior, validation failure paths, 404/500 paths, and frontend loading/error states
