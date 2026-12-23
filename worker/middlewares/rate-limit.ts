import { CONTACT_MESSAGES } from '@shared/contact';
import { defineMiddleware } from 'hono/handler';
import type { AppEnv } from '../app-env';
import { tooManyRequests } from '../models/app-error';

// Sin la cabecera de Cloudflare (en local) todas las peticiones comparten la misma cuenta.
const LOCAL_KEY = 'local';

export const limitContactAttempts = defineMiddleware<AppEnv>(async (c, next) => {
  const key = `contact:${c.req.header('CF-Connecting-IP') ?? LOCAL_KEY}`;
  const { success } = await c.env.CONTACT_RATE_LIMITER.limit({ key });

  if (!success) {
    throw tooManyRequests(CONTACT_MESSAGES.demasiadosIntentos);
  }
  await next();
});
