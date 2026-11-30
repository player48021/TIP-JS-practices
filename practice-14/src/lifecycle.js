import { setTimeout, clearTimeout } from 'node:timers';

export function createShutdown({ server, pool, logger, timeoutMs = 10_000 }) {
  let closing;
  return (signal) => {
    if (closing) {
      return closing;
    }
    async function shutdown() {
      let timer;
      try {
        const deadline = new Promise((_, reject) => {
          timer = setTimeout(() => reject(new Error('Истёк срок завершения сервера.')), timeoutMs);
        });
        async function closeResources() {
          try {
            await new Promise((resolve, reject) => {
              server.close((error) => (error ? reject(error) : resolve()));
            });
          } finally {
            await pool.end();
          }
        }
        await Promise.race([closeResources(), deadline]);
        logger.info('shutdown_complete', { signal });
      } catch (error) {
        logger.error('shutdown_failed', { signal });
        throw error;
      } finally {
        clearTimeout(timer);
      }
    }
    closing = shutdown();
    return closing;
  };
}
