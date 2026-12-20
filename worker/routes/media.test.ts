import { reset } from 'cloudflare:test';
import { env } from 'cloudflare:workers';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import app from '../index';

const IMAGE = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0x00, 0x57, 0x45, 0x42, 0x50]);

beforeEach(() => {
  vi.spyOn(console, 'log').mockImplementation(() => undefined);
});

afterEach(async () => {
  vi.restoreAllMocks();
  await reset();
});

const request = (path: string) =>
  app.request(path, undefined, { ...env, ENVIRONMENT: 'production' });

test.each([
  ['portada/0f8e2c1a.webp', 'image/webp'],
  ['profesionales/foto.jpg', 'image/jpeg'],
  ['seo.png', 'image/png'],
])('una imagen guardada en R2 (%s) se sirve con su tipo y caché larga', async (key, type) => {
  await env.MEDIA.put(key, IMAGE);

  const response = await request(`/media/${key}`);

  expect(response.status).toBe(200);
  expect(response.headers.get('Content-Type')).toBe(type);
  expect(response.headers.get('Cache-Control')).toBe('public, max-age=31536000, immutable');
  expect(response.headers.get('ETag')).toBeTruthy();
  expect(new Uint8Array(await response.arrayBuffer())).toEqual(IMAGE);
});

test('el tipo sale de la extensión, no del que se guardó en R2', async () => {
  await env.MEDIA.put('portada.webp', IMAGE, { httpMetadata: { contentType: 'text/html' } });

  const response = await request('/media/portada.webp');

  expect(response.headers.get('Content-Type')).toBe('image/webp');
});

test('una imagen que no existe da 404 en JSON', async () => {
  const response = await request('/media/no-existe.webp');

  expect(response.status).toBe(404);
  expect(await response.json()).toEqual({
    error: { code: 'not_found', message: 'No encontramos esa imagen.' },
  });
});

test.each([
  ['subir de carpeta', '/media/..%2Fsecreto.webp'],
  ['barra inicial', '/media//portada.webp'],
  ['barra inicial codificada', '/media/%2Fportada.webp'],
  ['tipo no permitido', '/media/portada.gif'],
  ['sin extensión', '/media/portada'],
  ['mayúsculas', '/media/Portada.webp'],
  ['vacía', '/media/'],
])('una clave inválida (%s) da 400 sin leer R2', async (_, path) => {
  const get = vi.spyOn(env.MEDIA, 'get');

  const response = await request(path);

  expect(response.status).toBe(400);
  expect(await response.json()).toEqual({
    error: { code: 'bad_request', message: 'La dirección de la imagen no es válida.' },
  });
  expect(get).not.toHaveBeenCalled();
});
