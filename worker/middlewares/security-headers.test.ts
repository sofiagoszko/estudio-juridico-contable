import { Hono } from 'hono';
import { expect, test } from 'vitest';
import type { AppEnv } from '../app-env';
import { securityHeaders } from './security-headers';

const app = new Hono<AppEnv>().use(securityHeaders).get('/', (c) => c.text('ok'));

const headersIn = async (ENVIRONMENT: string) =>
  (await app.request('/', undefined, { ENVIRONMENT })).headers;

test.each(['production', '', 'Local'])(
  'con ENVIRONMENT "%s" usa la CSP estricta',
  async (environment) => {
    const headers = await headersIn(environment);

    expect(headers.get('Content-Security-Policy')?.split('; ')).toEqual([
      "default-src 'none'",
      "script-src 'self' https://challenges.cloudflare.com https://static.cloudflareinsights.com",
      "style-src 'self'",
      "img-src 'self'",
      "font-src 'self'",
      "connect-src 'self' https://cloudflareinsights.com",
      'frame-src https://challenges.cloudflare.com',
      "manifest-src 'self'",
      "form-action 'self'",
      "base-uri 'none'",
      "frame-ancestors 'none'",
    ]);
  },
);

test('en local permite scripts y estilos en línea, y nada más', async () => {
  const local = (await headersIn('local')).get('Content-Security-Policy');
  const strict = (await headersIn('production')).get('Content-Security-Policy');

  expect(local).toContain("https://static.cloudflareinsights.com 'unsafe-inline'; style-src");
  expect(local).toContain("style-src 'self' 'unsafe-inline';");
  expect(local?.replaceAll(" 'unsafe-inline'", '')).toBe(strict);
});

test('envía el resto de las cabeceras de seguridad', async () => {
  const headers = await headersIn('production');

  expect(headers.get('Strict-Transport-Security')).toBe('max-age=31536000');
  expect(headers.get('X-Content-Type-Options')).toBe('nosniff');
  expect(headers.get('Referrer-Policy')).toBe('strict-origin-when-cross-origin');
  expect(headers.get('X-Frame-Options')).toBe('DENY');
  expect(headers.get('Permissions-Policy')).toContain('camera=()');
  expect(headers.get('Permissions-Policy')).not.toContain('clipboard-write');
});
