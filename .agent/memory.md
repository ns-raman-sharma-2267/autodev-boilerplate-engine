# Module Summary

- apps/api: Express API with layered controller -> service -> repository flow, centralized error handling, and Zod-based request validation.
- apps/web: React + Vite frontend with API abstraction in services/apiClient and component-level UI rendering in App.
- packages/shared: Shared schemas and domain types for boilerplate entities.
- scripts: Workspace automation helpers including Husky setup guard for environments without .git metadata.

## Audit Summary

- High: `apps/web/src/services/apiClient.ts` ignores Vite env wiring and falls back to localhost, which will break deployed frontend-to-API calls.
- High: API list/detail responses expose Mongoose `_id` documents while the frontend expects `id`, causing contract drift and unstable React list keys.
- Medium: `apps/api/src/repositories/boilerplateRepository.ts` updates documents without `runValidators`, so persistence-layer validation can be bypassed.

## Testing Coverage (2026-04-23)

- Backend unit coverage expanded in `apps/api/test/boilerplateService.test.ts` for create/list/get/update/delete service behavior, including 404 `AppError` branches.
- Backend integration coverage expanded in `apps/api/test/boilerplate.integration.test.ts` with Supertest for CRUD success paths, Zod validation failures (400), not-found paths (404), unknown routes (404), and unexpected errors (500).
- Frontend component coverage expanded in `apps/web/test/App.test.tsx` for loading, ready, empty, and error UI states.
- Frontend user interaction coverage added in `apps/web/test/App.interaction.test.tsx` for retry flow after a failed request.
- Frontend API client coverage added in `apps/web/test/apiClient.test.ts` for default/custom base URL and failed-request error handling.

## Documentation Summary (2026-04-23)

- Root `README.md` rewritten as production-ready project documentation with setup guide, module explanations, operational constraints, and workspace command references using pnpm.
- Added `docs/API.md` containing complete endpoint reference, validation rules, error envelopes, payload samples, and contract notes.
- Added `docs/ARCHITECTURE.md` containing system overview, layer-by-layer backend flow, frontend/API boundary guidance, runtime configuration, and testing strategy.
- Documentation explicitly records current response-shape mismatch (`_id` vs `id`) as a known contract risk with recommended normalization approach.

## Refactor Improvements Summary (2026-04-23)

- Maintainability: deduplicated service-level not-found handling through a shared guard method in `BoilerplateService`.
- Readability: extracted repository constants for sort and update options to reduce inline query noise.
- Data integrity: enabled Mongoose update validators in repository patch flow.
- Frontend contract safety: mapped backend `_id` to frontend `id` in `apiClient`, keeping backend responses unchanged.
- Client robustness: centralized URL joining and safe JSON parsing logic for easier future endpoint expansion.
- Regression status: backend and frontend Jest suites pass after refactor.
