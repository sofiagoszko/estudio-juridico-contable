import { env } from 'cloudflare:workers';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import app from './index';

const SECURITY_HEADERS = [
  'Content-Security-Policy',
  'Strict-Transport-Security',
  'X-Content-Type-Options',
  'Referrer-Policy',
  'Permissions-Policy',
  'X-Request-Id',
];
const UUID = /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/;

const html = () =>
  new Response('<!doctype html>', { headers: { 'Content-Type': 'text/html', ETag: '"v1"' } });

const consoleLog = vi.spyOn(console, 'log');

beforeEach(() => {
  consoleLog.mockImplementation(() => undefined);
});

afterEach(() => {
  consoleLog.mockReset();
});

async function request(path: string, init?: RequestInit, getAsset: () => Response = html) {
  const fetchAsset = vi.fn(() => Promise.resolve().then(getAsset));
  const ASSETS = {
    fetch: fetchAsset,
    connect: () => {
      throw new Error('Los archivos estáticos no usan connect');
    },
  };
  const response = await app.request(path, init, { ...env, ENVIRONMENT: 'production', ASSETS });

  return { response, fetchAsset };
}

test.each(['GET', 'POST'])('%s a una ruta inexistente de la API da 404 en JSON', async (method) => {
  const { response, fetchAsset } = await request('/api/inexistente', {
    method,
    headers: { Origin: env.ALLOWED_ORIGIN },
  });

  expect(response.status).toBe(404);
  expect(response.headers.get('Content-Type')).toContain('application/json');
  expect(await response.json()).toEqual({
    error: { code: 'not_found', message: 'No encontramos lo que buscás.' },
  });
  expect(fetchAsset).not.toHaveBeenCalled();
});

test('fuera de la API responde con los archivos del sitio y conserva sus cabeceras', async () => {
  const { response } = await request(
    '/assets/index.js',
    undefined,
    () =>
      new Response('export {};', {
        headers: { 'Content-Type': 'text/javascript', ETag: '"v1"' },
      }),
  );

  expect(response.status).toBe(200);
  expect(await response.text()).toBe('export {};');
  expect(response.headers.get('Content-Type')).toBe('text/javascript');
  expect(response.headers.get('ETag')).toBe('"v1"');
});

test('un error no controlado devuelve un 500 genérico, sin mensaje interno ni stack', async () => {
  const { response } = await request('/', undefined, () => {
    throw new Error('clave-secreta');
  });

  expect(response.status).toBe(500);
  expect(await response.json()).toEqual({
    error: {
      code: 'internal_error',
      message: 'Tuvimos un problema. Probá de nuevo en unos minutos.',
    },
  });
});

test.each([
  { name: '200 de la API', path: '/api/health', status: 200, getAsset: html },
  { name: '404 de la API', path: '/api/inexistente', status: 404, getAsset: html },
  { name: 'HTML', path: '/', status: 200, getAsset: html },
  {
    name: '304',
    path: '/',
    status: 304,
    getAsset: () => new Response(null, { status: 304 }),
  },
  {
    name: '500',
    path: '/',
    status: 500,
    getAsset: () => {
      throw new Error('falla');
    },
  },
])('$name lleva todas las cabeceras de seguridad', async ({ path, status, getAsset }) => {
  const { response } = await request(path, undefined, getAsset);

  expect(response.status).toBe(status);
  for (const header of SECURITY_HEADERS) {
    expect(response.headers.get(header), header).toBeTruthy();
  }
});

test('el id de petición lo genera el Worker y es el mismo del log', async () => {
  const { response } = await request('/api/health', {
    headers: { 'X-Request-Id': 'id-del-cliente' },
  });
  const id = response.headers.get('X-Request-Id');

  expect(id).toMatch(UUID);
  expect(consoleLog).toHaveBeenCalledExactlyOnceWith(
    expect.stringContaining(`"requestId":"${id}"`),
  );
});
