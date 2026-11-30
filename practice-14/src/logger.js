import { randomUUID } from 'node:crypto';
import { performance } from 'node:perf_hooks';

const severity = { debug: 10, info: 20, warn: 30, error: 40 };
const secretFields = new Set(['password', 'authorization', 'cookie', 'connectionstring']);
const requestIdPattern = /^[A-Za-z0-9._-]{1,64}$/;

export function createLogger({
  level = 'info',
  output = (line) => process.stdout.write(line),
  clock = () => new Date(),
} = {}) {
  if (!Object.hasOwn(severity, level)) {
    throw new TypeError('Некорректный уровень логирования.');
  }
  function log(entryLevel, event, fields = {}) {
    if (severity[entryLevel] < severity[level]) {
      return;
    }
    const record = {
      ...fields,
      timestamp: new Date(clock()).toISOString(),
      level: entryLevel,
      event,
    };
    const json = JSON.stringify(record, (key, value) =>
      secretFields.has(key.toLowerCase()) ? '[REDACTED]' : value,
    );
    output(json + '\n');
  }

  return {
    debug: (event, fields) => log('debug', event, fields),
    info: (event, fields) => log('info', event, fields),
    warn: (event, fields) => log('warn', event, fields),
    error: (event, fields) => log('error', event, fields),
  };
}

export function requestLogger({
  logger,
  createRequestId = randomUUID,
  clock = () => performance.now(),
}) {
  return (req, res, next) => {
    const candidate = req.get('X-Request-Id');
    const requestId = candidate && requestIdPattern.test(candidate) ? candidate : createRequestId();
    const { method, path } = req;
    const start = clock();
    res.set('X-Request-Id', requestId);
    res.once('finish', () => {
      const status = res.statusCode;
      const level = status >= 500 ? 'error' : status >= 400 ? 'warn' : 'info';
      logger[level]('http_request', {
        requestId,
        method,
        path,
        status,
        durationMs: clock() - start,
      });
    });
    next();
  };
}
