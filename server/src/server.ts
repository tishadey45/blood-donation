import { connectToMongoDB, disconnectFromMongoDB } from './config/db.js';
import { env } from './config/env.js';
import { ensureIndexes } from './config/indexes.js';
import { logger } from './lib/logger.js';
import app from './app.js';

try {
  await connectToMongoDB();
  await ensureIndexes();
} catch (error) {
  const message = error instanceof Error ? error.message : 'Unknown startup error';
  logger.error({ error: message }, 'server startup failed');
  await disconnectFromMongoDB().catch(() => undefined);
  process.exit(1);
}

const server = app.listen(env.PORT, () => {
  console.log(`API listening on http://localhost:${env.PORT}`);
});

let shuttingDown = false;

function shutdown(signal: NodeJS.Signals): void {
  if (shuttingDown) {
    return;
  }

  shuttingDown = true;
  logger.info({ signal }, 'server shutting down');

  server.close(async (error) => {
    if (error) {
      logger.error({ err: error }, 'server shutdown failed');
      process.exitCode = 1;
    }

    try {
      await disconnectFromMongoDB();
      logger.info('MongoDB disconnected');
    } catch (disconnectError) {
      logger.error({ err: disconnectError }, 'MongoDB disconnect failed');
      process.exitCode = 1;
    }

    if (!error) {
      logger.info('server stopped');
    }
  });
}

if (!process.env.VERCEL) {
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}
