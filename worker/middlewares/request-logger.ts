import { defineMiddleware } from 'hono/handler';
import type { AppEnv } from '../app-env';
import { toAppError } from '../models/app-error';

interface LoggerDeps {
  write?: (line: string) => void;
  now?: () => number;
}

export const requestLogger = ({
  write = (line) => console.log(line),
  now = Date.now,
}: LoggerDeps = {}) =>
  defineMiddleware<AppEnv>(async (c, next) => {
    const start = now();
    await next();

    write(
      JSON.stringify({
        requestId: c.get('requestId'),
        method: c.req.method,
        path: c.req.path,
        status: c.res.status,
        durationMs: now() - start,
        errorCode: c.error && toAppError(c.error).code,
      }),
    );
  });
