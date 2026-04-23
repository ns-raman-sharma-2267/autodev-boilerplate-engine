import { GoogleGenerativeAI } from '@google/generative-ai';

import { env } from '../config/env.js';

export interface GenerateCodeOptions {
  stack: string[];
  description?: string;
  projectName: string;
}

interface RetryConfig {
  initialDelayMs: number;
  maxAttempts: number;
}

interface DependencySet {
  dependencies: Record<string, string>;
  devDependencies: Record<string, string>;
}

const MODEL_FALLBACKS = [
  'gemini-3.0-pro-preview',
  'gemini-3-flash-preview',
  'gemini-3.1-flash-light-preview',
] as const;
const RETRY_CONFIG: RetryConfig = {
  initialDelayMs: 750,
  maxAttempts: 3,
};

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function normalizeStack(stack: string[]): string[] {
  return [...new Set(stack.map((item) => item.trim()).filter(Boolean))];
}

function normalizeKey(input: string): string {
  return input.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function hasStack(stack: string[], aliases: string[]): boolean {
  const normalized = stack.map(normalizeKey);

  return aliases.some((alias) => normalized.includes(normalizeKey(alias)));
}

function isRateLimitError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error);
  const normalized = message.toLowerCase();

  return (
    normalized.includes('429') ||
    normalized.includes('resource_exhausted') ||
    normalized.includes('rate limit') ||
    normalized.includes('quota')
  );
}

function isRetryableError(error: unknown): boolean {
  if (isRateLimitError(error)) {
    return true;
  }

  const message = error instanceof Error ? error.message : String(error);
  const normalized = message.toLowerCase();

  return (
    normalized.includes('timeout') ||
    normalized.includes('temporar') ||
    normalized.includes('unavailable') ||
    normalized.includes('503')
  );
}

async function generateWithRetry(modelName: string, prompt: string): Promise<string> {
  if (!env.GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY is not configured');
  }

  const client = new GoogleGenerativeAI(env.GEMINI_API_KEY);
  const model = client.getGenerativeModel({ model: modelName });

  let lastError: Error | null = null;

  for (let attempt = 1; attempt <= RETRY_CONFIG.maxAttempts; attempt += 1) {
    try {
      const result = await model.generateContent(prompt);
      const text = result.response.text();

      if (!text.trim()) {
        throw new Error(`Empty response from model ${modelName}`);
      }

      return text;
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));

      if (!isRetryableError(lastError) || attempt === RETRY_CONFIG.maxAttempts) {
        break;
      }

      const delay = RETRY_CONFIG.initialDelayMs * 2 ** (attempt - 1);
      await sleep(delay);
    }
  }

  throw lastError ?? new Error(`Failed to generate content with model ${modelName}`);
}

function extractJsonPayload(text: string): string {
  const fencedMatch = text.match(/```json\s*([\s\S]*?)```/i);

  if (fencedMatch?.[1]) {
    return fencedMatch[1].trim();
  }

  const objectMatch = text.match(/\{[\s\S]*\}/);

  if (objectMatch?.[0]) {
    return objectMatch[0];
  }

  throw new Error('No JSON payload found in AI response');
}

function sanitizePath(filePath: string): string | null {
  const trimmed = filePath.trim().replace(/\\/g, '/');

  if (!trimmed || trimmed.startsWith('/') || trimmed.includes('..')) {
    return null;
  }

  return trimmed;
}

function parseGeneratedFiles(text: string): Record<string, string> {
  const payloadText = extractJsonPayload(text);
  const parsed = JSON.parse(payloadText) as
    | { files?: Array<{ path?: string; content?: string }> }
    | Record<string, string>;

  const output: Record<string, string> = {};

  if ('files' in parsed && Array.isArray(parsed.files)) {
    for (const file of parsed.files) {
      if (!file.path || typeof file.content !== 'string') {
        continue;
      }

      const safePath = sanitizePath(file.path);

      if (safePath) {
        output[safePath] = file.content;
      }
    }

    return output;
  }

  for (const [key, value] of Object.entries(parsed)) {
    if (typeof value !== 'string') {
      continue;
    }

    const safePath = sanitizePath(key);

    if (safePath) {
      output[safePath] = value;
    }
  }

  return output;
}

function buildPrompt(options: GenerateCodeOptions): string {
  const stack = normalizeStack(options.stack);

  return `You are generating project starter files.
Project name: ${options.projectName}
Architecture/tools list: ${stack.join(', ')}
Description: ${options.description ?? 'General purpose starter'}

Return only JSON with this shape:
{
  "files": [
    { "path": "src/index.ts", "content": "..." }
  ]
}

Rules:
- Include multiple files based on the tool list, not only one file.
- Use TypeScript where appropriate.
- Include practical starter code, not placeholders.
- If architecture includes frontend tools (React, Tailwind), include frontend files under web/.
- If architecture includes backend tools (Express, GraphQL, MongoDB), include backend files under api/.
- Avoid markdown fences in file content.
- Keep each file reasonably short and runnable.`;
}

function fallbackGeneratedFiles(stack: string[]): Record<string, string> {
  const output: Record<string, string> = {
    'src/index.ts': "console.log('Starter initialized');\n",
  };

  if (hasStack(stack, ['node', 'nodejs'])) {
    output['api/src/server.ts'] = `import express from 'express';

const app = express();
app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

const port = Number(process.env.PORT ?? 4000);
app.listen(port, () => {
  console.log(\`API listening on \${port}\`);
});
`;
  }

  if (hasStack(stack, ['express'])) {
    output['api/src/routes/index.ts'] = `import { Router } from 'express';

export const router = Router();

router.get('/', (_req, res) => {
  res.json({ message: 'Hello from Express starter' });
});
`;
  }

  if (hasStack(stack, ['mongodb', 'mongoose'])) {
    output['api/src/models/ExampleModel.ts'] = `import { Schema, model } from 'mongoose';

const exampleSchema = new Schema(
  {
    name: { type: String, required: true },
  },
  { timestamps: true },
);

export const ExampleModel = model('Example', exampleSchema);
`;
  }

  if (hasStack(stack, ['graphql', 'apollo'])) {
    output['api/src/graphql/schema.ts'] = `export const typeDefs = \`#graphql
  type Query {
    health: String!
  }
\`;

export const resolvers = {
  Query: {
    health: () => 'ok',
  },
};
`;
  }

  if (hasStack(stack, ['react'])) {
    output['web/src/App.tsx'] = `export function App() {
  return (
    <main>
      <h1>React starter ready</h1>
      <p>Edit web/src/App.tsx to begin.</p>
    </main>
  );
}
`;

    output['web/src/main.tsx'] = `import React from 'react';
import ReactDOM from 'react-dom/client';

import { App } from './App';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
`;
  }

  if (hasStack(stack, ['tailwind', 'tailwindcss'])) {
    output['web/src/styles.css'] = `@tailwind base;
@tailwind components;
@tailwind utilities;

body {
  @apply bg-slate-950 text-slate-100;
}
`;
  }

  return output;
}

export function buildPackageDependencies(stack: string[]): DependencySet {
  const dependencies: Record<string, string> = {};
  const devDependencies: Record<string, string> = {
    typescript: '^5.3.3',
    '@types/node': '^20.10.6',
  };

  if (hasStack(stack, ['node', 'nodejs'])) {
    dependencies.dotenv = '^16.5.0';
  }

  if (hasStack(stack, ['express'])) {
    dependencies.express = '^5.1.0';
    dependencies.cors = '^2.8.5';
  }

  if (hasStack(stack, ['mongodb', 'mongoose'])) {
    dependencies.mongoose = '^8.14.1';
  }

  if (hasStack(stack, ['graphql'])) {
    dependencies.graphql = '^16.11.0';
  }

  if (hasStack(stack, ['apollo', 'apolloserver'])) {
    dependencies['@apollo/server'] = '^4.12.2';
    dependencies.graphql = dependencies.graphql ?? '^16.11.0';
  }

  if (hasStack(stack, ['react'])) {
    dependencies.react = '^18.3.1';
    dependencies['react-dom'] = '^18.3.1';
    devDependencies.vite = '^6.4.1';
    devDependencies['@vitejs/plugin-react'] = '^4.7.0';
  }

  if (hasStack(stack, ['tailwind', 'tailwindcss'])) {
    devDependencies.tailwindcss = '^3.4.17';
    devDependencies.postcss = '^8.5.6';
    devDependencies.autoprefixer = '^10.4.21';
  }

  if (hasStack(stack, ['jest'])) {
    devDependencies.jest = '^29.7.0';
    devDependencies['ts-jest'] = '^29.1.1';
    devDependencies['@types/jest'] = '^29.5.14';
  }

  if (Object.keys(dependencies).length === 0) {
    dependencies.dotenv = '^16.5.0';
  }

  return {
    dependencies,
    devDependencies,
  };
}

export async function generateStackSpecificFiles(
  options: GenerateCodeOptions,
): Promise<Record<string, string>> {
  const stack = normalizeStack(options.stack);

  if (!env.GEMINI_API_KEY) {
    return fallbackGeneratedFiles(stack);
  }

  const prompt = buildPrompt({
    ...options,
    stack,
  });

  let lastError: Error | null = null;

  for (const modelName of MODEL_FALLBACKS) {
    try {
      const raw = await generateWithRetry(modelName, prompt);
      const parsed = parseGeneratedFiles(raw);

      if (Object.keys(parsed).length > 0) {
        return parsed;
      }

      lastError = new Error(`Model ${modelName} returned no usable files`);
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));

      if (!isRateLimitError(lastError)) {
        continue;
      }
    }
  }

  if (lastError) {
    console.warn(`Gemini generation failed, using fallback templates: ${lastError.message}`);
  }

  return fallbackGeneratedFiles(stack);
}
