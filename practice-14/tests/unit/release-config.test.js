import assert from 'node:assert/strict';
import test from 'node:test';
import { readConfig } from '../../src/config.js';

const defaults = { DATABASE_URL: 'postgresql://example' };

test('readConfig читает API_HOST и отклоняет пробельное значение', () => {
  assert.equal(readConfig({ ...defaults, API_HOST: '0.0.0.0' }).host, '0.0.0.0');
  for (const API_HOST of ['', ' ', 'local host', 'x'.repeat(256)]) {
    assert.throws(() => readConfig({ ...defaults, API_HOST }), /API_HOST/);
  }
});
test('readConfig применяет безопасные значения среды', () => {
  const { host, environment, logLevel, releaseVersion } = readConfig(defaults);
  assert.deepEqual(
    { host, environment, logLevel, releaseVersion },
    {
      host: '127.0.0.1',
      environment: 'development',
      logLevel: 'info',
      releaseVersion: '0.0.0-local',
    },
  );
  assert.equal(
    readConfig({ ...defaults, LOG_LEVEL: 'warn', RELEASE_VERSION: '1.0.0-rc_1' }).logLevel,
    'warn',
  );
});
test('readConfig отклоняет неизвестные параметры релиза', () => {
  for (const [name, value] of [
    ['NODE_ENV', 'prod'],
    ['LOG_LEVEL', 'verbose'],
    ['RELEASE_VERSION', '1 0'],
    ['RELEASE_VERSION', 'x'.repeat(65)],
  ]) {
    assert.throws(() => readConfig({ ...defaults, [name]: value }), new RegExp(name));
  }
});
test('readConfig запрещает reset в production', () => {
  assert.throws(
    () => readConfig({ ...defaults, NODE_ENV: 'production', ENABLE_DEBUG_RESET: 'true' }),
    /ENABLE_DEBUG_RESET/,
  );
  assert.equal(readConfig({ ...defaults, NODE_ENV: 'production' }).enableDebugReset, false);
});
