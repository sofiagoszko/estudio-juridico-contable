import { defineMiddleware } from 'hono/handler';
import type { AppEnv } from '../app-env';
import { forbidden, unsupportedMediaType } from '../models/app-error';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);
const JSON_TYPE = /^application\/json\s*(?:;|$)/i;
const IMAGE_TYPE = /^image\/[a-z0-9.+-]+\s*(?:;|$)/i;

export const requireAllowedOrigin = defineMiddleware<AppEnv>(async (c, next) => {
  const { ALLOWED_ORIGIN } = c.env;
  const isAllowed = ALLOWED_ORIGIN !== '' && c.req.header('Origin') === ALLOWED_ORIGIN;

  if (!SAFE_METHODS.has(c.req.method) && !isAllowed) {
    throw forbidden();
  }
  await next();
});

// Un formulario de otro sitio solo puede enviar tipos simples sin pedir permiso al navegador.
const requireContentType = (pattern: RegExp) =>
  defineMiddleware<AppEnv>(async (c, next) => {
    if (!SAFE_METHODS.has(c.req.method) && !pattern.test(c.req.header('Content-Type') ?? '')) {
      throw unsupportedMediaType();
    }
    await next();
  });

export const requireJson = requireContentType(JSON_TYPE);

export const requireImage = requireContentType(IMAGE_TYPE);
