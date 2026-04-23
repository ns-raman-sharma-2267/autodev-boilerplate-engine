import { connectDatabase } from './config/database.js';
import { env } from './config/env.js';
import { createApp } from './app.js';

async function bootstrap(): Promise<void> {
  try {
    await connectDatabase();

    const app = createApp();
    app.listen(env.PORT, () => {
      process.stdout.write(`API listening on ${env.PORT}\n`);
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    process.stderr.write(`API bootstrap failed: ${message}\n`);
    process.exitCode = 1;
  }
}

void bootstrap();
