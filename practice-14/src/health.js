import { Router } from 'express';

export function createHealthRouter({ store, releaseVersion }) {
  const router = Router({ caseSensitive: true });
  router.get('/live', (_req, res) => res.json({ status: 'ok' }));
  router.get('/ready', async (_req, res) => {
    let ready = false;
    try {
      ready = await store.ping();
    } catch {
      // Readiness exposes a status only; driver errors may contain connection details.
    }
    res.status(ready ? 200 : 503).json({
      status: ready ? 'ready' : 'not_ready',
      version: releaseVersion,
    });
  });
  return router;
}
