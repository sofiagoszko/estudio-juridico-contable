import { env } from 'cloudflare:workers';
import { Hono } from 'hono';
import { expect, test } from 'vitest';
import type { AppEnv } from '../app-env';
import { requireAllowedOrigin, requireImage, requireJson } from './csrf';
import { errorHandler } from './error-handler';

const ALLOWED_ORIGIN = 'https://estudio.example';
const JSON_TYPE = 'application/json';
const MEDIA_PATH = '/api/admin/media';

const app = new Hono<AppEnv>()
  .use('/api/*', requireAllowedOrigin)
  .use('/api/admin/content', requireJson)
  .use(MEDIA_PATH, requireImage)
  .all('*', (c) => c.text('ok'));
app.onError(errorHandler);

const request = (
  method: string,
  headers: Record<string, string> = {},
  path = '/api/admin/content',
  allowedOrigin = ALLOWED_ORIGIN,
) => app.request(path, { method, headers }, { ...env, ALLOWED_ORIGIN: allowedOrigin });

test.each([
  ['sin Origin', {}],
  ['con otro dominio', { Origin: 'https://malicioso.example' }],
  ['con un subdominio', { Origin: 'https://otro.estudio.example' }],
  ['con un dominio que empieza igual', { Origin: 'https://estudio.example.malicioso.com' }],
  ['con http', { Origin: 'http://estudio.example' }],
  ['con otro puerto', { Origin: 'https://estudio.example:8443' }],
  ['con Origin null', { Origin: 'null' }],
])('PUT %s da 403', async (_case, headers) => {
  const response = await request('PUT', { 'Content-Type': JSON_TYPE, ...headers });

  expect(response.status).toBe(403);
  expect(await response.json()).toEqual({
    error: { code: 'forbidden', message: 'No tenés permiso para hacer esto.' },
  });
});

test.each<Record<string, string>>([{}, { Origin: '' }])(
  'con ALLOWED_ORIGIN vacía nada pasa (%o)',
  async (headers) => {
    const response = await request(
      'PUT',
      { 'Content-Type': JSON_TYPE, ...headers },
      '/api/admin/content',
      '',
    );

    expect(response.status).toBe(403);
  },
);

test.each(['POST', 'PUT', 'PATCH', 'DELETE'])('%s exige el origen', async (method) => {
  expect((await request(method, { 'Content-Type': JSON_TYPE })).status).toBe(403);
});

test.each([
  ['text/plain', { 'Content-Type': 'text/plain' }],
  ['un formulario', { 'Content-Type': 'application/x-www-form-urlencoded' }],
  ['un tipo parecido', { 'Content-Type': 'application/jsonp' }],
  ['ningún tipo', {}],
])('PUT al panel con %s da 415', async (_case, headers) => {
  const response = await request('PUT', { Origin: ALLOWED_ORIGIN, ...headers });

  expect(response.status).toBe(415);
  expect(await response.json()).toEqual({
    error: {
      code: 'unsupported_media_type',
      message: 'El formato de los datos no es válido.',
    },
  });
});

test.each([JSON_TYPE, 'application/json; charset=utf-8', 'Application/JSON'])(
  'PUT con el origen correcto y "%s" pasa',
  async (contentType) => {
    const response = await request('PUT', {
      Origin: ALLOWED_ORIGIN,
      'Content-Type': contentType,
    });

    expect(response.status).toBe(200);
  },
);

test.each([
  ['text/plain', { 'Content-Type': 'text/plain' }],
  ['un formulario con archivos', { 'Content-Type': 'multipart/form-data; boundary=x' }],
  ['JSON', { 'Content-Type': JSON_TYPE }],
  ['ningún tipo', {}],
])('POST de una imagen con %s da 415', async (_case, headers) => {
  const response = await request('POST', { Origin: ALLOWED_ORIGIN, ...headers }, MEDIA_PATH);

  expect(response.status).toBe(415);
});

test.each(['image/webp', 'image/jpeg', 'Image/JPEG'])(
  'POST de una imagen con el origen correcto y "%s" pasa',
  async (contentType) => {
    const response = await request(
      'POST',
      { Origin: ALLOWED_ORIGIN, 'Content-Type': contentType },
      MEDIA_PATH,
    );

    expect(response.status).toBe(200);
  },
);

test('POST de una imagen sin el origen correcto da 403 antes de mirar el tipo', async () => {
  const response = await request('POST', { 'Content-Type': 'image/webp' }, MEDIA_PATH);

  expect(response.status).toBe(403);
});

test('fuera del panel se exige el origen, pero no JSON', async () => {
  const path = '/api/contact';

  expect((await request('POST', { Origin: ALLOWED_ORIGIN }, path)).status).toBe(200);
  expect((await request('POST', {}, path)).status).toBe(403);
});

test.each(['GET', 'HEAD', 'OPTIONS'])('%s no se ve afectado', async (method) => {
  expect((await request(method)).status).toBe(200);
});
