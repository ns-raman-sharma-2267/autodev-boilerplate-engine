# Architecture Notes

## System Overview

The repository is a pnpm monorepo with three workspaces:

- `apps/api`: HTTP API and business logic
- `apps/web`: UI and client-side state handling
- `packages/shared`: reusable schemas and types

## High-Level Design

```text
[Browser UI]
    |
    v
[apps/web: apiClient]
    |
HTTP JSON
    |
    v
[apps/api: Express Routes]
    -> Controllers
    -> Services
    -> Repositories
    -> MongoDB (Mongoose)
```

## Backend Layering

### 1. Routes

Routes map HTTP methods and paths to controllers.

- `/api/health`
- `/api/boilerplates`

### 2. Controllers

Controllers:

- Parse route params and request bodies
- Validate payloads through Zod schemas
- Call service methods
- Return HTTP status codes and JSON responses

### 3. Services

Services:

- Implement domain rules
- Convert missing entities to `AppError(404, 'Boilerplate not found')`
- Keep business logic independent from HTTP and persistence details

### 4. Repositories

Repositories:

- Encapsulate all Mongoose operations
- Return persisted entities via `.lean()`
- Keep database query logic separate from service logic

### 5. Middleware and Error Handling

Middleware order:

1. Security/logging/parsing (`helmet`, `cors`, `express.json`, `morgan`)
2. Route handlers
3. Not found middleware
4. Centralized error handler

Error policy:

- Zod errors -> `400 Validation failed`
- AppError -> defined status code with message and optional details
- Unknown errors -> `500 Internal server error`

## Frontend Architecture

### UI Flow

`App.tsx` uses a simple fetch state model:

- `idle` -> initial state
- `loading` -> in-flight request
- `ready` -> data loaded
- `error` -> request failed, retry available

### API Access Boundary

All API calls are centralized in `apps/web/src/services/apiClient.ts`.

This keeps:

- transport details out of components
- request behavior testable in isolation
- endpoint changes localized to one module

## Shared Package Role

`packages/shared` is the contract package:

- shared Zod schemas for payload validation
- shared TypeScript interfaces for domain entities

This is intended to reduce backend/frontend drift and duplicate definitions.

## Runtime Configuration

Backend config (`apps/api/src/config/env.ts`) validates runtime environment with Zod.

Key variables:

- `NODE_ENV`
- `PORT`
- `MONGODB_URI`
- `CORS_ORIGIN`

Database lifecycle:

- `connectDatabase()` before server startup
- `disconnectDatabase()` for teardown/test scenarios

## Testing Strategy

- API integration tests: route behavior, validation failures, not-found, and 500 handling
- Service tests: domain behavior and repository interaction
- Frontend tests: loading/ready/error states and retry interaction
- API client tests: base URL behavior and request failure handling

## Production Constraints and Guardrails

- Preserve controller -> service -> repository layering
- Keep validation in Zod schemas and pass failures through centralized middleware
- Keep API traffic behind frontend client abstraction
- Keep shared contracts in `packages/shared`
- Use pnpm workspace scripts for consistent CI behavior

## Known Contract Risk

Current API responses use `_id` while frontend contracts expect `id`.

Impact:

- client-side keying and mapping inconsistencies
- contract drift between backend and frontend

Recommended mitigation:

- normalize outgoing API entities to `id` at the controller/service boundary
- update tests and shared types to enforce one canonical shape
