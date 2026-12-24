import { defineMiddleware } from 'hono/handler';
import type { AppEnv } from '../app-env';
import { API_PREFIX, NOINDEX } from '../config';
import { isAdminPath } from '../models/page-path';

const isPrivate = (path: string) => isAdminPath(path) || path.startsWith(API_PREFIX);

export const robotsTag = defineMiddleware<AppEnv>(async (c, next) => {
  await next();

  if (c.env.ENVIRONMENT !== 'production' || isPrivate(c.req.path)) {
    c.header('X-Robots-Tag', NOINDEX);
  }
});
