import assert from 'node:assert/strict';
import test from 'node:test';
import { createApp } from '../../src/app.js';
import { request, startServer } from '../support/http.js';

async function observe(t, ping, path) {
  const running = await startServer(createApp({ store: { ping }, releaseVersion: '1.0.0' }));
  t.after(() => running.close());
  return request(running.origin, path);
}

test('liveness отвечает без обращения к PostgreSQL', async (t) => {
  let calls = 0;
  const result = await observe(
    t,
    async () => {
      calls++;
      throw new Error('database unavailable');
    },
    '/health/live',
  );
  assert.equal(calls, 0);
  assert.equal(result.response.status, 200);
  assert.deepEqual(result.body, { status: 'ok' });
});
test('readiness сообщает версию при доступной БД', async (t) => {
  let calls = 0;
  const result = await observe(
    t,
    async () => {
      calls++;
      return true;
    },
    '/health/ready',
  );
  assert.equal(calls, 1);
  assert.equal(result.response.status, 200);
  assert.deepEqual(result.body, { status: 'ready', version: '1.0.0' });
});
test('readiness отвечает 503 без внутренних деталей при отказе БД', async (t) => {
  for (const ping of [
    async () => false,
    async () => {
      throw new Error('private driver detail');
    },
  ]) {
    const result = await observe(t, ping, '/health/ready');
    assert.equal(result.response.status, 503);
    assert.deepEqual(result.body, { status: 'not_ready', version: '1.0.0' });
  }
});
