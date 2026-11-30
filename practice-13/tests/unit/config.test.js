import assert from 'node:assert/strict';
import test from 'node:test';
import { readConfig } from '../../src/config.js';

test('readConfig читает полную корректную конфигурацию', () => {
  const config = readConfig({
    API_PORT: '5513',
    DATABASE_URL: 'postgresql://user:password@127.0.0.1:5432/test',
    ENABLE_DEBUG_RESET: 'true',
  });
  assert.deepEqual(config, {
    port: 5513,
    connectionString: 'postgresql://user:password@127.0.0.1:5432/test',
    enableDebugReset: true,
  });
});

test('readConfig использует безопасные значения по умолчанию', () => {
  const config = readConfig({ DATABASE_URL: 'postgresql://example' });
  assert.equal(config.port, 5505);
  assert.equal(config.enableDebugReset, false);
});

test('readConfig требует непустой DATABASE_URL', () => {
  for (const env of [{}, { DATABASE_URL: '  ' }]) {
    assert.throws(() => readConfig(env), /DATABASE_URL/);
  }
});

test('readConfig проверяет тип и границы порта', () => {
  for (const API_PORT of ['1023', '65536', 'abc', '5513.5']) {
    assert.throws(() => readConfig({ DATABASE_URL: 'example', API_PORT }), /API_PORT/);
  }
  for (const port of [1024, 65535]) {
    assert.equal(readConfig({ DATABASE_URL: 'example', API_PORT: String(port) }).port, port);
  }
});

test('readConfig строго разбирает ENABLE_DEBUG_RESET', () => {
  for (const enabled of [true, false]) {
    assert.equal(
      readConfig({ DATABASE_URL: 'example', ENABLE_DEBUG_RESET: String(enabled) }).enableDebugReset,
      enabled,
    );
  }
  assert.throws(
    () => readConfig({ DATABASE_URL: 'example', ENABLE_DEBUG_RESET: 'yes' }),
    /ENABLE_DEBUG_RESET/,
  );
});

test('вариант 1: порт требует каноническую десятичную запись', () => {
  for (const API_PORT of ['01', '05505', ' 5505', '5505 ', '5505extra']) {
    assert.throws(() => readConfig({ DATABASE_URL: 'example', API_PORT }), /API_PORT/);
  }
});
