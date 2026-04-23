import { type Readable } from 'stream';

import archiver from 'archiver';

import {
  buildPackageDependencies,
  generateStackSpecificFiles,
} from '../services/codeGeneratorService.js';

export interface BoilerplateTemplate {
  name: string;
  description: string;
  stack: string[];
}

function toSlug(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export async function createBoilerplateZip(boilerplate: BoilerplateTemplate): Promise<Readable> {
  const archive = archiver('zip', { zlib: { level: 9 } });
  const folderName = toSlug(boilerplate.name) || 'starter-template';

  const deps = buildPackageDependencies(boilerplate.stack);
  const packageJson = {
    name: folderName,
    version: '1.0.0',
    private: true,
    description: boilerplate.description,
    type: 'module',
    scripts: {
      dev: 'node --watch src/index.ts',
      build: 'tsc',
      start: 'node dist/index.js',
      test: 'jest',
    },
    keywords: boilerplate.stack,
    dependencies: deps.dependencies,
    devDependencies: deps.devDependencies,
  };

  const readme = `# ${boilerplate.name}

${boilerplate.description}

## Architecture and Tools

- ${boilerplate.stack.join('\n- ')}

## Quick Start

\`\`\`bash
npm install
npm run dev
\`\`\`
`;

  const tsconfig = {
    compilerOptions: {
      target: 'ES2022',
      module: 'ESNext',
      moduleResolution: 'bundler',
      strict: true,
      outDir: './dist',
      rootDir: '.',
      esModuleInterop: true,
      skipLibCheck: true,
      resolveJsonModule: true,
    },
    include: ['**/*.ts', '**/*.tsx'],
    exclude: ['node_modules', 'dist'],
  };

  const gitignore = `node_modules/
dist/
.env
.env.local
*.log
`;

  archive.append(JSON.stringify(packageJson, null, 2), { name: `${folderName}/package.json` });
  archive.append(readme, { name: `${folderName}/README.md` });
  archive.append(JSON.stringify(tsconfig, null, 2), { name: `${folderName}/tsconfig.json` });
  archive.append(gitignore, { name: `${folderName}/.gitignore` });

  const generatedFiles = await generateStackSpecificFiles({
    stack: boilerplate.stack,
    description: boilerplate.description,
    projectName: boilerplate.name,
  });

  if (!generatedFiles['src/index.ts']) {
    archive.append(`console.log('${boilerplate.name} ready');\n`, {
      name: `${folderName}/src/index.ts`,
    });
  }

  for (const [relativePath, content] of Object.entries(generatedFiles)) {
    archive.append(content, { name: `${folderName}/${relativePath}` });
  }

  void archive.finalize();

  return archive;
}
