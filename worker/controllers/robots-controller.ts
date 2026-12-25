import type { Context } from 'hono';
import type { AppEnv } from '../app-env';
import { ROBOTS_TXT_BLOCK_ALL, ROBOTS_TXT_PRODUCTION, SITEMAP_PATH } from '../config';

export function getRobots(c: Context<AppEnv>) {
  const { ENVIRONMENT, ALLOWED_ORIGIN } = c.env;
  if (ENVIRONMENT !== 'production') {
    return c.text(ROBOTS_TXT_BLOCK_ALL);
  }

  // El protocolo exige una dirección completa: sin dominio, no se anuncia el sitemap.
  const sitemap = ALLOWED_ORIGIN ? `\nSitemap: ${ALLOWED_ORIGIN}${SITEMAP_PATH}\n` : '';
  return c.text(`${ROBOTS_TXT_PRODUCTION}${sitemap}`);
}
