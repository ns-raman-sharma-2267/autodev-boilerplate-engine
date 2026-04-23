# Architecture Decisions

- Monorepo manager: pnpm workspace with apps and packages split for clear service boundaries.
- Backend pattern: strict controller -> service -> repository to isolate transport, business rules, and persistence concerns.
- Validation strategy: Zod schemas at API boundaries with centralized error transformation.
- Frontend API strategy: all HTTP access is encapsulated in services/apiClient to prevent component-level fetch sprawl.
- Tooling baseline: ESLint + Prettier + Husky with Jest/Supertest/RTL for quality gates.
- Runtime module format: ESM with TypeScript NodeNext settings across workspaces.

## Testing Strategy (2026-04-23)

- Backend unit tests target the service layer directly and mock repository dependencies to isolate business logic and error translation (`AppError` handling).
- Backend integration tests run through Express routes with Supertest while mocking Mongoose model methods; this validates request/response contracts, middleware behavior, and controller-service wiring without a real database.
- Frontend component tests mock the API client module and focus on rendered state transitions for successful, empty, and failed fetches.
- Frontend interaction tests use React Testing Library + `user-event` against user-visible controls (`Retry`) to validate recovery flows.
- Frontend `apiClient` tests mock `fetch` to verify base URL resolution and HTTP error behavior at the API abstraction boundary.

## Security Decisions (2026-04-23)

- Decision: Block production release until authentication and authorization are implemented for `/api/boilerplates`.
  - Rationale: Current unauthenticated CRUD is a critical OWASP A01/A07 risk.

- Decision: Add abuse controls (rate limiting and endpoint throttling) before external exposure.
  - Rationale: Public write endpoints currently allow high-volume destructive traffic.

- Decision: Enforce strict identifier validation (ObjectId format) at controller boundary.
  - Rationale: Prevent malformed-ID 500s and reduce attack surface for noisy probing.

- Decision: Limit validation detail returned to clients in production.
  - Rationale: Preserve developer ergonomics in non-prod while reducing reconnaissance value.

- Decision: Keep `pnpm audit --prod` as a mandatory gate and add CI dependency scanning.
  - Rationale: No known vulnerabilities now, but continuous detection is required.

- Decision: Keep injection prevention posture through ODM query APIs and schema validation; prohibit raw operator query construction.
  - Rationale: No exploitable injection path currently confirmed.

## Refactoring Decisions (2026-04-23)

- Decision: Consolidate repeated not-found checks into a single `requireBoilerplate` guard in the service layer.
  - Rationale: Reduces duplication, keeps error semantics consistent, and improves maintainability without changing API responses.

- Decision: Enable `runValidators: true` for repository updates and centralize query option constants.
  - Rationale: Preserves data integrity during patch operations and improves readability by removing inline magic objects.

- Decision: Normalize frontend data mapping from backend `_id` to frontend `id` inside the API client boundary.
  - Rationale: Preserves backend contract while keeping UI type contracts stable and preventing keying/runtime mismatch risks.

- Decision: Standardize API client URL composition and response parsing helpers.
  - Rationale: Improves scalability for future endpoints and avoids repeated URL/JSON handling logic.
