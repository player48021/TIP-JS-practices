import assert from 'node:assert/strict';
import test from 'node:test';
import { createShutdown } from '../../src/lifecycle.js';

function prepare(close, timeoutMs) {
  const events = [];
  const shutdown = createShutdown({
    server: {
      close: (finished) => {
        events.push('server.close');
        close(finished);
      },
    },
    pool: {
      end: async () => {
        events.push('pool.end');
      },
    },
    logger: {
      info: (event, fields) => events.push([event, fields.signal]),
      error: (event, fields) => events.push([event, fields.signal]),
    },
    timeoutMs,
  });
  return { shutdown, events };
}

test('shutdown закрывает HTTP и пул по порядку', async () => {
  const { shutdown, events } = prepare((done) => done());
  await shutdown('SIGTERM');
  assert.deepEqual(events, ['server.close', 'pool.end', ['shutdown_complete', 'SIGTERM']]);
});
test('повторный shutdown возвращает тот же Promise', async () => {
  let finish;
  const { shutdown, events } = prepare((done) => {
    finish = done;
  });
  const first = shutdown('SIGINT');
  assert.equal(shutdown('SIGTERM'), first);
  finish();
  await first;
  assert.equal(events.filter((item) => item === 'pool.end').length, 1);
});
test('shutdown завершается ошибкой после таймаута', async () => {
  const { shutdown, events } = prepare(() => {}, 5);
  await assert.rejects(shutdown('SIGTERM'), /срок/);
  assert.deepEqual(events, ['server.close', ['shutdown_failed', 'SIGTERM']]);
});
test('при ошибке HTTP-закрытия pool всё равно освобождается', async () => {
  const { shutdown, events } = prepare((done) => done(new Error('cannot close server')));
  await assert.rejects(shutdown('SIGINT'), /cannot close server/);
  assert.deepEqual(events, ['server.close', 'pool.end', ['shutdown_failed', 'SIGINT']]);
});
