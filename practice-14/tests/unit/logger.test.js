import assert from 'node:assert/strict';
import test from 'node:test';
import { EventEmitter } from 'node:events';
import { createLogger, requestLogger } from '../../src/logger.js';

function capture(level = 'info') {
  const lines = [];
  const logger = createLogger({ level, output: (line) => lines.push(line), clock: () => 0 });
  return { logger, lines };
}

test('logger выпускает одну JSON-строку с обязательными полями', () => {
  const { logger, lines } = capture();
  logger.info('test', { status: 200 });
  assert.equal(lines.length, 1);
  assert.equal(lines[0].split('\n').length, 2);
  assert.deepEqual(JSON.parse(lines[0]), {
    timestamp: '1970-01-01T00:00:00.000Z',
    level: 'info',
    event: 'test',
    status: 200,
  });
});
test('logger фильтрует записи по уровню', () => {
  const { logger, lines } = capture('warn');
  logger.debug('debug');
  logger.info('info');
  logger.warn('warn');
  logger.error('error');
  assert.deepEqual(
    lines.map((line) => JSON.parse(line).level),
    ['warn', 'error'],
  );
  assert.throws(() => createLogger({ level: 'invalid' }), /уровень/);
});
test('logger скрывает поля с секретами независимо от регистра', () => {
  const { logger, lines } = capture();
  logger.info('test', {
    Password: 'alpha',
    nested: [{ authorization: 'beta', Cookie: 'gamma', ConnectionString: 'delta' }],
  });
  const result = JSON.parse(lines[0]);
  assert.equal(result.Password, '[REDACTED]');
  assert.deepEqual(result.nested, [
    { authorization: '[REDACTED]', Cookie: '[REDACTED]', ConnectionString: '[REDACTED]' },
  ]);
  assert.doesNotMatch(lines[0], /alpha|beta|gamma|delta/);
});

function simulate(middleware, candidate, status = 200) {
  let nextCalls = 0;
  const response = new EventEmitter();
  response.statusCode = status;
  response.set = (_header, value) => {
    response.requestId = value;
  };
  middleware(
    {
      get: () => candidate,
      method: 'GET',
      path: '/api/tasks',
      originalUrl: '/api/tasks?q=private',
    },
    response,
    () => {
      nextCalls++;
    },
  );
  assert.equal(nextCalls, 1);
  response.emit('finish');
  return response.requestId;
}

test('requestLogger возвращает id и фиксирует ответ без query', () => {
  const { logger, lines } = capture();
  let tick = 0;
  const middleware = requestLogger({
    logger,
    createRequestId: () => 'generated-uuid',
    clock: () => tick++ * 4,
  });
  assert.equal(simulate(middleware), 'generated-uuid');
  assert.deepEqual(JSON.parse(lines[0]), {
    timestamp: '1970-01-01T00:00:00.000Z',
    level: 'info',
    event: 'http_request',
    requestId: 'generated-uuid',
    method: 'GET',
    path: '/api/tasks',
    status: 200,
    durationMs: 4,
  });
  assert.doesNotMatch(lines[0], /private/);
  simulate(middleware, undefined, 400);
  simulate(middleware, undefined, 503);
  assert.deepEqual(
    lines.map((line) => JSON.parse(line).level),
    ['info', 'warn', 'error'],
  );
});

test('вариант 1: X-Request-Id ограничен длиной и видом символов', () => {
  const { logger, lines } = capture();
  const middleware = requestLogger({ logger, createRequestId: () => 'generated', clock: () => 0 });
  const accepted = 'Valid_request.ID-42';
  const boundary = 'a'.repeat(64);
  assert.equal(simulate(middleware, accepted), accepted);
  assert.equal(simulate(middleware, boundary), boundary);
  for (const invalid of ['bad id', 'a'.repeat(65), 'заявка', 'id,other']) {
    assert.equal(simulate(middleware, invalid), 'generated');
  }
  assert.deepEqual(
    lines.map((line) => JSON.parse(line).requestId),
    [accepted, boundary, ...Array(4).fill('generated')],
  );
});
