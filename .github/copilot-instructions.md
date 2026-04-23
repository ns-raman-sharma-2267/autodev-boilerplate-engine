# AutoDev Boilerplate Engine Copilot Instructions

- Monorepo uses pnpm workspaces with `apps/api`, `apps/web`, and `packages/shared`.
- Backend architecture is controller -> service -> repository.
- Backend stack is Node.js, Express, TypeScript, MongoDB, Mongoose, and Zod.
- Frontend stack is React, Vite, TypeScript, and TailwindCSS.
- Keep API access behind the frontend client in `apps/web/src/services/apiClient.ts`.
- Keep validation in Zod schemas and translate failures through centralized error handling.
- Keep code production-ready, modular, and aligned with existing naming and folder structure.
- Use ESLint, Prettier, Husky, Jest, Supertest, and React Testing Library for quality checks.
- Prefer complete implementations over partial snippets.
- Use pnpm for install, build, lint, and test commands.
