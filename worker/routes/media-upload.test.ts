import { reset } from 'cloudflare:test';
import { env } from 'cloudflare:workers';
import { MAX_IMAGEN_BYTES, MEDIDAS_IMAGEN } from '@shared/media';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import app from '../index';
import { ACCESS_AUD, ACCESS_TEAM_DOMAIN, jwks, signToken } from '../test/access';
import { jpeg, pdf, webpLossless, webpLossy } from '../test/images';

const ALLOWED_ORIGIN = 'https://estudio.example';
const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/;
const token = await signToken();

const { portada, 'portada-movil': portadaMovil } = MEDIDAS_IMAGEN;
const portadaWebp = () => webpLossy(portada.ancho, portada.alto);

beforeEach(() => {
  vi.spyOn(console, 'log').mockImplementation(() => undefined);
  vi.spyOn(globalThis, 'fetch').mockImplementation(() => Promise.resolve(Response.json(jwks)));
});

afterEach(async () => {
  vi.restoreAllMocks();
  await reset();
});

const vars = { ENVIRONMENT: 'production', ACCESS_TEAM_DOMAIN, ACCESS_AUD, ALLOWED_ORIGIN };

function upload(
  body: BodyInit,
  { uso = 'portada', headers = {} }: { uso?: string; headers?: Record<string, string> } = {},
) {
  return app.request(
    `/api/admin/media?uso=${uso}`,
    {
      method: 'POST',
      headers: {
        'Cf-Access-Jwt-Assertion': token,
        Origin: ALLOWED_ORIGIN,
        'Content-Type': 'image/webp',
        ...headers,
      },
      body,
    },
    { ...env, ...vars },
  );
}

const storedKeys = async () => (await env.MEDIA.list()).objects.map(({ key }) => key);

const errorOf = async (response: Response) =>
  (await response.json<{ error: { code: string; message: string } }>()).error;

test('una imagen válida se guarda en R2 con una clave generada por el servidor', async () => {
  const bytes = portadaWebp();

  const response = await upload(bytes);

  expect(response.status).toBe(201);
  expect(response.headers.get('Cache-Control')).toBe('no-store');
  const { clave } = await response.json<{ clave: string }>();
  expect(clave).toMatch(new RegExp(`^portada/${UUID.source}\\.webp$`));
  expect(await storedKeys()).toEqual([clave]);

  const stored = await env.MEDIA.get(clave);
  expect(stored?.httpMetadata?.contentType).toBe('image/webp');
  expect(new Uint8Array((await stored?.arrayBuffer()) ?? new ArrayBuffer(0))).toEqual(bytes);
});

test('la imagen subida se sirve en /media con su clave', async () => {
  const { clave } = await (
    await upload(webpLossless(portadaMovil.ancho, portadaMovil.alto), { uso: 'portada-movil' })
  ).json<{
    clave: string;
  }>();

  const served = await app.request(`/media/${clave}`, undefined, { ...env, ...vars });

  expect(served.status).toBe(200);
  expect(served.headers.get('Content-Type')).toBe('image/webp');
});

test('cada subida recibe una clave nueva, aunque sea el mismo archivo', async () => {
  const first = await (await upload(portadaWebp())).json<{ clave: string }>();
  const second = await (await upload(portadaWebp())).json<{ clave: string }>();

  expect(first.clave).not.toBe(second.clave);
  expect(await storedKeys()).toHaveLength(2);
});

test('un JPEG se guarda como .jpg, aunque el navegador diga que es WebP', async () => {
  const response = await upload(jpeg(1200, 630), { uso: 'seo' });

  expect(response.status).toBe(201);
  const { clave } = await response.json<{ clave: string }>();
  expect(clave).toMatch(new RegExp(`^seo/${UUID.source}\\.jpg$`));
  expect((await env.MEDIA.head(clave))?.httpMetadata?.contentType).toBe('image/jpeg');
});

test('el cliente no puede elegir la clave', async () => {
  const response = await app.request(
    '/api/admin/media?uso=portada&clave=portada/mia.webp&key=../secreto.webp',
    {
      method: 'POST',
      headers: {
        'Cf-Access-Jwt-Assertion': token,
        Origin: ALLOWED_ORIGIN,
        'Content-Type': 'image/webp',
      },
      body: portadaWebp(),
    },
    { ...env, ...vars },
  );

  const { clave } = await response.json<{ clave: string }>();
  expect(clave).toMatch(new RegExp(`^portada/${UUID.source}\\.webp$`));
});

test('un PDF renombrado a .jpg da 400 y no guarda nada', async () => {
  const response = await upload(new File([pdf()], 'foto.jpg', { type: 'image/jpeg' }), {
    headers: { 'Content-Type': 'image/jpeg' },
  });

  expect(response.status).toBe(400);
  expect(await errorOf(response)).toEqual({
    code: 'bad_request',
    message: 'El archivo no es una imagen JPG o WebP. Elegí una foto y probá de nuevo.',
  });
  expect(await storedKeys()).toEqual([]);
});

test('una imagen con otras medidas da 400 y no guarda nada', async () => {
  const response = await upload(webpLossy(800, 1000), { uso: 'portada' });

  expect(response.status).toBe(400);
  expect((await errorOf(response)).message).toBe(
    'La imagen tiene que medir 1920 × 800 píxeles. Volvé a elegir la foto.',
  );
  expect(await storedKeys()).toEqual([]);
});

test('un archivo de más de 2 MB da 413 y no guarda nada', async () => {
  const bytes = new Uint8Array(MAX_IMAGEN_BYTES + 1);
  bytes.set(portadaWebp());

  const response = await upload(bytes);

  expect(response.status).toBe(413);
  expect(await errorOf(response)).toEqual({
    code: 'payload_too_large',
    message: 'La imagen pesa más de 2 MB. Elegí otra foto y probá de nuevo.',
  });
  expect(await storedKeys()).toEqual([]);
});

test('sin el JWT de Access da 401', async () => {
  const response = await app.request(
    '/api/admin/media?uso=portada',
    {
      method: 'POST',
      headers: { Origin: ALLOWED_ORIGIN, 'Content-Type': 'image/webp' },
      body: portadaWebp(),
    },
    { ...env, ...vars },
  );

  expect(response.status).toBe(401);
  expect(await storedKeys()).toEqual([]);
});

test('con un Origin incorrecto da 403', async () => {
  const response = await upload(portadaWebp(), {
    headers: { Origin: 'https://malicioso.example' },
  });

  expect(response.status).toBe(403);
  expect(await storedKeys()).toEqual([]);
});

test('con un tipo que no es de imagen da 415', async () => {
  const response = await upload(portadaWebp(), {
    headers: { 'Content-Type': 'multipart/form-data; boundary=x' },
  });

  expect(response.status).toBe(415);
});

test.each(['fondo', '', 'PORTADA', '../portada'])('el uso "%s" da 400', async (uso) => {
  const response = await upload(portadaWebp(), { uso: encodeURIComponent(uso) });

  expect(response.status).toBe(400);
  expect(await storedKeys()).toEqual([]);
});
