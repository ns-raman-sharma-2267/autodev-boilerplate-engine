# QA Guide

This guide helps QA testers verify frontend behavior, API connectivity, and core boilerplate registry workflows.

## 1. Scope

- Frontend app in apps/web
- Boilerplate API in apps/api
- End-to-end flow for listing and creating boilerplates

## 2. Prerequisites

- Node.js 20+
- pnpm 10+
- MongoDB 6+ running locally or remotely

## 3. Environment Setup

1. Install dependencies from repo root:
   pnpm install
2. Configure apps/api/.env:
   NODE_ENV=development
   PORT=4000
   MONGODB_URI=mongodb://127.0.0.1:27017/autodev
   CORS_ORIGIN=http://localhost:5173
   GEMINI_API_KEY=your-api-key-here (optional; get free key from https://aistudio.google.com/apikey)
3. Configure apps/web/.env:
   VITE_API_BASE_URL=http://localhost:4000/api
4. Start all apps from repo root:
   pnpm dev

Expected:

- API responds on http://localhost:4000
- Frontend responds on http://localhost:5173
- If GEMINI_API_KEY is set, AI code generation is enabled
- If not set, fallback templates are used automatically

## 4. Do We Need Seeders?

Seeders are optional in this boilerplate.

- If the database is empty, the frontend still works and shows an empty state.
- QA can create test records directly from the Create boilerplate form in the UI.
- If needed, QA can seed quickly by sending POST requests to the API.

## 5. Quick Test Data (API Seed Alternative)

Run from repo root:

curl -X POST http://localhost:4000/api/boilerplates -H "Content-Type: application/json" -d "{\"name\":\"MERN SaaS Starter\",\"description\":\"Starter with auth, billing, and CI pipeline.\",\"stack\":[\"MongoDB\",\"Express\",\"React\",\"Node.js\"],\"status\":\"active\"}"

curl -X POST http://localhost:4000/api/boilerplates -H "Content-Type: application/json" -d "{\"name\":\"Admin Template\",\"description\":\"Dashboard-focused template with role controls.\",\"stack\":[\"MongoDB\",\"Express\",\"React\",\"Node.js\"],\"status\":\"draft\"}"

## 6. Frontend Test Checklist

1. Open the app and confirm header text renders.
2. Confirm status pill transitions:
   loading -> ready (or error if API is unavailable).
3. Confirm summary cards show counts for Total, Active, Draft, Archived.
4. Create a new boilerplate from the form and verify:
   - The new item appears in the registry list.
   - List count increases.
   - Form clears Name and Description after success.
5. Search by keyword and verify list filtering works.
6. Filter by status (all, active, draft, archived) and verify displayed items.
7. Click Refresh and verify list reloads.
8. **Download boilerplate as ZIP** and verify:
   - Download button appears on each item (↓ Download)
   - Click triggers browser download
   - ZIP file includes: package.json, README.md, tsconfig.json, .gitignore, src/ with generated files
   - Generated files match the stack (e.g., if React, includes React component; if Express, includes server setup)
   - Can extract and run: npm install && npm run dev without errors
9. **AI Code Generation** (if GEMINI_API_KEY is set):
   - Downloaded files contain AI-generated boilerplate code
   - If key is not set, fallback templates are used
   - Verify downloaded boilerplate includes models/ routes/ components/ as appropriate
10. If API is down, verify error state and Retry behavior.
11. Validate responsive behavior:
    - Desktop width (>= 900px)
    - Tablet/mobile width (< 900px)

## 7. API Test Checklist

1. GET /api/boilerplates returns 200 and array payload.
2. POST /api/boilerplates with valid payload returns 201 and created object.
3. POST /api/boilerplates with invalid payload returns 400.
4. GET /api/boilerplates/:id returns 200 for existing ID.
5. GET /api/boilerplates/:id returns 404 for unknown ID.
6. **GET /api/boilerplates/:id/download returns 200 and ZIP file**:
   - Content-Type is application/zip
   - Content-Disposition includes filename (e.g., boilerplate-name.zip)
   - ZIP contains package.json, README.md, tsconfig.json, .gitignore, src/
   - AI-generated files included if GEMINI_API_KEY configured
   - Fallback templates used if key not set or API fails
7. **Download endpoint resilience**:
   - Retries on Gemini API transient failures
   - Fallback to templates on permanent API failure
   - Logs generation attempts (check server console)

## 8. Automated Tests

From repo root:

- Run all tests: pnpm test
- Run web tests only: pnpm --filter @autodev/web test
- Run API tests only: pnpm --filter @autodev/api test

## 9. AI Code Generation & Resilient Architecture

### How It Works

- **AI-Powered Generation**: When downloading a boilerplate, the backend uses Gemini API to generate stack-specific code files.
- **Resilient Retry Logic**: Uses exponential backoff (1s → 2s → 4s) with up to 3 retries on transient failures.
- **Graceful Fallback**: If Gemini API is unavailable or key not set, automatic fallback to built-in templates.
- **Stack Detection**: Generates appropriate files based on selected stack:
  - **Express**: Creates route handlers, middleware setup
  - **MongoDB**: Generates Mongoose models with schemas
  - **React**: Includes component structure and hooks examples
  - **Node.js**: Provides server initialization code

### Testing Resilience

1. **With API Key** (Enabled):
   - Download a boilerplate and verify generated code quality
   - Check server logs: "Generating boilerplate files for stack..."
   - Verify files are production-ready (typed, following best practices)

2. **Without API Key** (Fallback):
   - Comment out GEMINI_API_KEY in .env
   - Download a boilerplate
   - Verify fallback templates included instead
   - Check server logs: "GEMINI_API_KEY not configured, using fallback templates"

3. **Transient Failure Handling**:
   - Temporarily block internet or mock API timeout
   - Attempt download
   - Verify fallback templates used with warning logged
   - Verify download still succeeds (resilience test)

## 10. Pass/Fail Criteria

Pass if:

- Frontend list, create, and download flows work without console/runtime errors.
- Filters/search/refresh behave as expected.
- Download generates valid ZIP files with stack-specific code.
- AI generation (if enabled) produces production-ready boilerplate.
- Fallback templates work when API unavailable or key not set.
- Resilient retry logic handles transient failures gracefully.
- API responds with correct status codes and payloads.
- Automated tests pass.

Fail if:

- Any critical flow (list, create, download, retry, filter) is broken.
- Downloaded ZIP is corrupt or missing required files.
- Validation errors are not surfaced correctly.
- API and frontend are out of sync on expected payload shape.
- Boilerplate generation always fails even with valid API key.
- Download hangs or times out (should fallback within ~10s).
