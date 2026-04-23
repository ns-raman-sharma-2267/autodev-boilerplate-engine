# Risks And Assumptions

- Assumption: Local MongoDB is available at mongodb://127.0.0.1:27017/autodev for development unless overridden by environment variables.
- Risk: Jest ESM execution depends on node experimental VM modules in current scripts; future Jest/Node upgrades may require script updates.
- Risk: Tailwind utility class detection warning appears because the UI currently uses mostly custom CSS classes.
- Assumption: Husky hook setup may run in environments without .git, so setup script intentionally no-ops in that case.

# Audit Findings

## High

- Web API base URL is effectively hardcoded to `http://localhost:4000/api` because `apps/web/src/services/apiClient.ts` reads `globalThis.__VITE_API_BASE_URL__`, but nothing in the app initializes that global and Vite env variables are not wired in. In production builds, the frontend will still call localhost instead of the deployed API. Fix: read `import.meta.env.VITE_API_BASE_URL` directly, validate it at startup, and fail fast if it is missing.
- The boilerplate API response shape does not match the frontend contract. `apps/api/src/repositories/boilerplateRepository.ts` returns lean Mongoose documents with `_id`, while `apps/web/src/App.tsx` and `apps/web/src/types/boilerplate.ts` expect `id`; the UI uses `boilerplate.id` as the React key. That creates unstable rendering and a broken client-side contract for list/detail views. Fix: map repository results into a DTO with `id`, `createdAt`, and `updatedAt` serialized as strings before sending them to the client, or align the frontend to the actual API payload consistently.

## Medium

- Update writes bypass Mongoose validation because `apps/api/src/repositories/boilerplateRepository.ts` calls `findByIdAndUpdate` without `runValidators: true`. The controller currently validates request bodies with Zod, but this is still a production risk because schema-level protections are not enforced at the persistence layer and future internal callers can persist invalid state. Fix: enable `runValidators` and `context: 'query'`, and consider disallowing empty PATCH bodies if no-op updates are not intended.

## Low

- The frontend list rendering assumes every item has a stable `id`, but the current API contract does not provide one. This is a direct consequence of the high-severity contract mismatch above and will also surface as React key warnings during rendering. Fix is the same DTO mapping or contract alignment.

## OWASP Security Audit (2026-04-23)

### Scope

- Standard used: OWASP Top 10 (2021)
- Focus: input validation flaws, authentication/authorization issues, injection vulnerabilities, dependency risks

### Confirmed Vulnerabilities

#### Critical

- Missing authentication and authorization on all boilerplate CRUD endpoints (`GET`, `POST`, `PATCH`, `DELETE`) in `apps/api/src/routes/boilerplateRoutes.ts` and mounted in `apps/api/src/app.ts` without access control middleware. Evidence also documented in `docs/API.md` (`No authentication is implemented`).
  - Exploit scenario: any internet client can list all records, then mass-delete or mass-modify by iterating IDs.
  - OWASP mapping: A01 Broken Access Control, A07 Identification and Authentication Failures.
  - Mitigation: add authentication middleware on `/api/boilerplates`, enforce per-resource authorization checks in service layer, and require authenticated identity context for all mutating operations.

#### High

- No rate limiting on publicly writable endpoints in `apps/api/src/app.ts` (only `helmet`, `cors`, `express.json`, `morgan` configured).
  - Exploit scenario: attacker automates high-frequency writes/deletes causing service degradation or data destruction.
  - OWASP mapping: A04 Insecure Design (missing abuse controls).
  - Mitigation: add endpoint-specific limits (stricter for write operations), IP/user throttling, and request burst controls.

#### Medium

- ID parameter validation only checks presence, not ObjectId format (`getBoilerplateId` in `apps/api/src/controllers/boilerplateController.ts`). Invalid IDs can trigger unhandled cast errors that fall through to generic 500 in `apps/api/src/middleware/errorHandler.ts`.
  - Exploit scenario: attacker floods malformed IDs to generate repeated 500s and noisy error conditions.
  - OWASP mapping: A05 Security Misconfiguration.
  - Mitigation: validate ObjectId format before repository calls and return 400 for invalid identifiers.

- Validation error responses expose full Zod issue details in `apps/api/src/middleware/errorHandler.ts`.
  - Exploit scenario: attacker probes payloads and learns exact schema constraints to optimize malicious request shaping.
  - OWASP mapping: A05 Security Misconfiguration.
  - Mitigation: return generic validation errors in production; keep detailed issues for development logs only.

- CORS is configured with `credentials: true` and runtime-driven origin (`env.CORS_ORIGIN`) in `apps/api/src/app.ts`.
  - Exploit scenario: unsafe production origin configuration could allow credentialed cross-origin requests from an attacker-controlled origin.
  - OWASP mapping: A05 Security Misconfiguration.
  - Mitigation: enforce strict allowlist validation for origins and avoid credentialed CORS unless explicitly required.

#### Low

- Frontend API base URL is read from mutable global state `globalThis.__VITE_API_BASE_URL__` with localhost fallback in `apps/web/src/services/apiClient.ts`.
  - Exploit scenario: if XSS exists elsewhere, attacker can repoint API requests to malicious infrastructure.
  - OWASP mapping: A05 Security Misconfiguration (client configuration hardening gap).
  - Mitigation: use `import.meta.env.VITE_API_BASE_URL` at build-time, validate protocol/host, and avoid mutable runtime global override.

### Injection Vulnerability Status

- No confirmed SQL/NoSQL injection primitives found in repository query paths (`findById`, `findByIdAndUpdate`, `findByIdAndDelete`) with current schema validation.
- Residual risk remains if future query construction introduces raw operators or string-built filters.

### Dependency Risk Status

- Command run: `pnpm audit --prod`
- Result: no known vulnerable packages reported at audit time.
- Residual risk: no CI-based automated dependency scanning workflow is present in `.github/workflows`.

### Recommended Priority Order

1. Implement authentication and authorization boundaries for all boilerplate endpoints.
2. Add rate limiting and abuse protection for read/write routes.
3. Add strict ID format validation and convert malformed IDs to 400 responses.
4. Reduce error detail exposure in production API responses.
5. Harden CORS and frontend API base URL handling.
6. Add automated dependency scanning in CI.
