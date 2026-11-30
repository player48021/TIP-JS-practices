import { createApp } from './app.js';
import { readConfig } from './config.js';
import { createPool } from './db.js';
import { createShutdown } from './lifecycle.js';
import { createLogger } from './logger.js';
import { createPostgresStore } from './store.js';

let logger = createLogger();
let pool;
try {
  const config = readConfig();
  const { host, port, enableDebugReset, releaseVersion } = config;
  logger = createLogger({ level: config.logLevel });
  pool = createPool(config.connectionString, logger);
  const store = createPostgresStore(pool);
  const app = createApp({ store, enableDebugReset, releaseVersion, logger });
  const server = app.listen(port, host, () =>
    logger.info('server_listening', { host, port, releaseVersion }),
  );
  const shutdown = createShutdown({ server, pool, logger });
  server.on('error', async (error) => {
    logger.error('server_listen_failed', {
      reason: error.code === 'EADDRINUSE' ? 'port_in_use' : 'listen_error',
    });
    process.exitCode = 1;
    try {
      await pool.end();
    } catch {
      logger.error('pool_close_failed');
    }
  });
  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.once(signal, () => {
      shutdown(signal).then(
        () => {
          process.exitCode = 0;
        },
        () => {
          process.exitCode = 1;
          server.closeAllConnections();
          process.exit(1);
        },
      );
    });
  }
} catch {
  logger.error('startup_failed', { reason: 'configuration_or_initialization' });
  if (pool) {
    await pool.end().catch(() => logger.error('pool_close_failed'));
  }
  process.exitCode = 1;
}
