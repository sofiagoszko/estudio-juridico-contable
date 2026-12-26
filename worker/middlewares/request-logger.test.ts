import { Hono } from 'hono';
import { expect, test, vi } from 'vitest';
import type { AppEnv } from '../app-env';
import { tooManyRequests } from '../models/app-error';
import { errorHandler } from './error-handler';
import { requestId } from './request-id';
import { requestLogger } from './request-logger';

function createApp() {
  const write = vi.fn<(line: string) => void>();
  const now = vi.fn<() => number>().mockReturnValueOnce(1000).mockReturnValueOnce(1025);

  const app = new Hono<AppEnv>();
  app.onError(errorHandler);
  app.use(requestId, requestLogger({ write, now }));
  app.post('/api/contact', async (c) => {
    await c.req.json();
    return c.json({ ok: true });
  });
  app.get('/api/limitado', () => {
    throw tooManyRequests();
  });
  app.get('/api/roto', () => {
    throw new Error('laura@example.com');
  });

  const request = (path: string, init?: RequestInit) =>
    app.request(path, init, { ENVIRONMENT: 'production' });

  return { request, write };
}

function parseOnlyLine(write: ReturnType<typeof createApp>['write']): unknown {
  expect(write).toHaveBeenCalledOnce();
  return JSON.parse(write.mock.calls[0]?.[0] ?? '');
}

test('registra solo los campos permitidos, sin cuerpo, query ni cabeceras', async () => {
  const { request, write } = createApp();

  const response = await request('/api/contact?email=laura@example.com', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Email': 'laura@example.com' },
    body: JSON.stringify({ email: 'laura@example.com', mensaje: 'Consulta privada' }),
  });

  expect(parseOnlyLine(write)).toStrictEqual({
    requestId: response.headers.get('X-Request-Id'),
    method: 'POST',
    path: '/api/contact',
    status: 200,
    durationMs: 25,
  });
});

test('registra el código de un AppError', async () => {
  const { request, write } = createApp();

  await request('/api/limitado');

  expect(parseOnlyLine(write)).toMatchObject({ status: 429, errorCode: 'too_many_requests' });
});

test('de un error no controlado registra solo el código genérico', async () => {
  const { request, write } = createApp();

  await request('/api/roto');

  expect(parseOnlyLine(write)).toMatchObject({ status: 500, errorCode: 'internal_error' });
  expect(write.mock.calls[0]?.[0]).not.toContain('laura@example.com');
});
