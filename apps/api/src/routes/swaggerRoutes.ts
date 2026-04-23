import { readFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

import { type NextFunction, type Request, type Response, Router } from 'express';
import swaggerUi from 'swagger-ui-express';
import { parse } from 'yaml';

interface OpenApiDocument {
  raw: string;
  parsed: Record<string, unknown>;
}

function loadOpenApiDocument(): OpenApiDocument | null {
  const currentDir = path.dirname(fileURLToPath(import.meta.url));
  const candidates = [
    path.resolve(currentDir, '../../../../docs/openapi.yaml'),
    path.resolve(process.cwd(), 'docs/openapi.yaml'),
    path.resolve(process.cwd(), '../docs/openapi.yaml'),
  ];

  for (const filePath of candidates) {
    try {
      const raw = readFileSync(filePath, 'utf8');
      return {
        raw,
        parsed: parse(raw) as Record<string, unknown>,
      };
    } catch {
      // Try the next candidate path.
    }
  }

  return null;
}

const openApi = loadOpenApiDocument();

export const swaggerRouter = Router();

/**
 * GET /api/docs/openapi.yaml
 * Returns the raw OpenAPI specification.
 */
swaggerRouter.get('/openapi.yaml', (_request, response) => {
  if (!openApi) {
    response.status(500).json({
      message: 'OpenAPI specification could not be loaded',
    });
    return;
  }

  response.type('application/yaml').send(openApi.raw);
});

/**
 * GET /api/docs
 * Serves the interactive Swagger UI.
 */
swaggerRouter.use(
  '/',
  (_request: Request, response: Response, next: NextFunction) => {
    if (!openApi) {
      response.status(500).json({
        message: 'Swagger UI is unavailable because OpenAPI specification could not be loaded',
      });
      return;
    }
    next();
  },
  swaggerUi.serve,
  swaggerUi.setup(openApi?.parsed ?? {}),
);
