import { defineMiddleware } from 'hono/handler';
import type { AppEnv } from '../app-env';
import { forbidden, unsupportedMediaType } from '../models/app-error';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);
const JSON_TYPE = /^application\/json\s*(?:;|$)/i;

export const requireAllowedOrigin = defineMiddleware<AppEnv>(async (c, next) => {
  const { ALLOWED_ORIGIN } = c.env;
  const isAllowed = ALLOWED_ORIGIN !== '' && c.req.header('Origin') === ALLOWED_ORIGIN;

  if (!SAFE_METHODS.has(c.req.method) && !isAllowed) {
    throw forbidden();
  }
  await next();
});

export const requireJson = defineMiddleware<AppEnv>(async (c, next) => {
  if (!SAFE_METHODS.has(c.req.method) && !JSON_TYPE.test(c.req.header('Content-Type') ?? '')) {
    throw unsupportedMediaType();
  }
  await next();
});
