import { connectToMongoDB, disconnectFromMongoDB } from '../config/db.js';
import { env } from '../config/env.js';
import { ensureIndexes } from '../config/indexes.js';
import { logger } from '../lib/logger.js';

async function provisionIndexes(): Promise<void> {
  try {
    await connectToMongoDB();
    await ensureIndexes();
    logger.info({ database: env.MONGODB_DB_NAME }, 'index provisioning complete');
  } finally {
    await disconnectFromMongoDB();
  }
}

provisionIndexes().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : 'Unknown provisioning error';
  logger.error({ error: message }, 'index provisioning failed');
  process.exitCode = 1;
});
