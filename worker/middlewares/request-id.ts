import { defineMiddleware } from 'hono/handler';
import type { AppEnv } from '../app-env';

export const requestId = defineMiddleware<AppEnv>(async (c, next) => {
  const id = crypto.randomUUID();
  c.set('requestId', id);
  await next();
  c.header('X-Request-Id', id);
});
