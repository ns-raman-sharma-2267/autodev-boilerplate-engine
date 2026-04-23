import mongoose from 'mongoose';

import { env } from './env.js';

const ATLAS_HELP_TEXT =
  'If using MongoDB Atlas, verify IP access list, database user credentials, and network TLS settings.';

async function connectWithUri(uri: string): Promise<void> {
  await mongoose.connect(uri, {
    connectTimeoutMS: env.MONGODB_CONNECT_TIMEOUT_MS,
    serverSelectionTimeoutMS: env.MONGODB_SERVER_SELECTION_TIMEOUT_MS,
  });
}

export async function connectDatabase(): Promise<void> {
  if (mongoose.connection.readyState === 1) {
    return;
  }

  try {
    await connectWithUri(env.MONGODB_URI);
  } catch (primaryError) {
    const shouldTryFallback =
      env.NODE_ENV === 'development' &&
      Boolean(env.MONGODB_FALLBACK_URI) &&
      env.MONGODB_FALLBACK_URI !== env.MONGODB_URI;

    if (shouldTryFallback) {
      try {
        await connectWithUri(env.MONGODB_FALLBACK_URI);
        return;
      } catch (fallbackError) {
        throw new Error(
          `Failed to connect to primary and fallback MongoDB URIs. Primary: ${primaryError instanceof Error ? primaryError.message : String(primaryError)}. Fallback: ${fallbackError instanceof Error ? fallbackError.message : String(fallbackError)}. ${ATLAS_HELP_TEXT}`,
        );
      }
    }

    throw new Error(
      `Failed to connect to MongoDB: ${primaryError instanceof Error ? primaryError.message : String(primaryError)}. ${ATLAS_HELP_TEXT}`,
    );
  }
}

export async function disconnectDatabase(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}
