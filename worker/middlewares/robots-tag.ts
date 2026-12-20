import { defineMiddleware } from 'hono/handler';
import type { AppEnv } from '../app-env';
import { ADMIN_PATH, NOINDEX } from '../config';

const isAdmin = (path: string) => path === ADMIN_PATH || path.startsWith(`${ADMIN_PATH}/`);

export const robotsTag = defineMiddleware<AppEnv>(async (c, next) => {
  await next();

  if (c.env.ENVIRONMENT !== 'production' || isAdmin(c.req.path)) {
    c.header('X-Robots-Tag', NOINDEX);
  }
});
