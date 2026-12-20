import { reset } from 'cloudflare:test';
import { env } from 'cloudflare:workers';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { MAX_CONTENT_BYTES } from '../config';
import app from '../index';
import { ACCESS_AUD, ACCESS_TEAM_DOMAIN, jwks, signToken, USER_EMAIL } from '../test/access';
import { contentTitled, example, kvWith } from '../test/content';

const ALLOWED_ORIGIN = 'https://estudio.example';
const token = await signToken();

beforeEach(() => {
  vi.spyOn(console, 'log').mockImplementation(() => undefined);
  vi.spyOn(globalThis, 'fetch').mockImplementation(() => Promise.resolve(Response.json(jwks)));
});

afterEach(async () => {
  vi.restoreAllMocks();
  await reset();
});

const request = (path: string, init?: RequestInit, vars: Partial<Env> = {}) =>
  app.request(path, init, {
    ...env,
    ENVIRONMENT: 'production',
    ACCESS_TEAM_DOMAIN,
    ACCESS_AUD,
    ALLOWED_ORIGIN,
    ...vars,
  });

const getAdmin = (path: string) =>
  request(`/api/admin${path}`, { headers: { 'Cf-Access-Jwt-Assertion': token } });

const put = (body: unknown, headers: Record<string, string> = {}) =>
  request('/api/admin/content', {
    method: 'PUT',
    headers: {
      'Cf-Access-Jwt-Assertion': token,
      'Content-Type': 'application/json',
      Origin: ALLOWED_ORIGIN,
      ...headers,
    },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });

async function save(titulo: string, versionId: string | null) {
  const response = await put({ versionId, content: contentTitled(titulo) });
  expect(response.status).toBe(200);
  return (await response.json<{ versionId: string }>()).versionId;
}

const savedKeys = async () => (await env.CONTENT.list()).keys;

describe('GET /api/content', () => {
  test('sin datos guardados devuelve el ejemplo', async () => {
    const response = await request('/api/content');

    expect(response.status).toBe(200);
    expect(response.headers.get('Cache-Control')).toBe('public, max-age=30');
    expect(await response.json()).toEqual(example);
  });

  test('devuelve lo último que se guardó, sin metadatos internos', async () => {
    await save('Estudio nuevo', null);

    expect(await (await request('/api/content')).json()).toEqual(contentTitled('Estudio nuevo'));
  });

  test('si KV falla da un 500 genérico, sin detalles ni stack', async () => {
    const CONTENT = kvWith({ get: () => Promise.reject(new Error('clave-secreta')) });

    const response = await request('/api/content', undefined, { CONTENT });

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({
      error: {
        code: 'internal_error',
        message: 'Tuvimos un problema. Probá de nuevo en unos minutos.',
      },
    });
  });
});

describe('lectura del panel', () => {
  test('GET /api/admin/content devuelve el contenido y su versión', async () => {
    expect(await (await getAdmin('/content')).json()).toEqual({
      versionId: null,
      content: example,
    });

    const versionId = await save('Estudio nuevo', null);
    const response = await getAdmin('/content');

    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expect(await response.json()).toEqual({ versionId, content: contentTitled('Estudio nuevo') });
  });

  test('GET /api/admin/versions lista de más nueva a más vieja, sin el contenido', async () => {
    const first = await save('Primera', null);
    const second = await save('Segunda', first);

    const response = await getAdmin('/versions');

    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expect(await response.json()).toEqual({
      versions: [second, first].map((versionId) => ({
        versionId,
        updatedAt: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T.+Z$/) as string,
        updatedBy: USER_EMAIL,
      })),
    });
  });

  test.each(['/content', '/versions', '/inexistente'])(
    'GET /api/admin%s sin sesión da 401 y no se guarda en caché',
    async (path) => {
      const response = await request(`/api/admin${path}`);

      expect(response.status).toBe(401);
      expect(response.headers.get('Cache-Control')).toBe('no-store');
    },
  );
});

describe('PUT /api/admin/content rechaza', () => {
  const body = { versionId: null, content: contentTitled('Estudio nuevo') };

  afterEach(async () => {
    expect(await savedKeys()).toEqual([]);
  });

  test('una petición sin sesión, con 401', async () => {
    expect((await put(body, { 'Cf-Access-Jwt-Assertion': '' })).status).toBe(401);
  });

  test('otro origen, con 403', async () => {
    expect((await put(body, { Origin: 'https://malicioso.example' })).status).toBe(403);
  });

  test('un cuerpo que no es JSON, con 415', async () => {
    expect((await put(body, { 'Content-Type': 'text/plain' })).status).toBe(415);
  });

  test('un cuerpo gigante, con 413', async () => {
    const response = await put(' '.repeat(MAX_CONTENT_BYTES + 1));

    expect(response.status).toBe(413);
    expect(await response.json()).toEqual({
      error: {
        code: 'payload_too_large',
        message: 'Los datos enviados son demasiado grandes.',
      },
    });
  });

  test('un JSON mal formado, con 400', async () => {
    const response = await put('{');

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      error: { code: 'bad_request', message: 'No pudimos leer los datos enviados.' },
    });
  });

  test('un contenido inválido, con 400 y el detalle de cada campo', async () => {
    const content = { ...contentTitled(''), contacto: { ...example.contacto, horario: '' } };

    const response = await put({ versionId: null, content });

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      error: {
        code: 'bad_request',
        message: 'Hay datos que corregir. Revisá los campos marcados.',
        fields: [
          { path: 'content.portada.titulo', message: 'Completá el título de la portada.' },
          { path: 'content.contacto.horario', message: 'Completá el horario de atención.' },
        ],
      },
    });
  });

  test.each([undefined, 'no-es-un-id'])('el versionId "%s", con 400', async (versionId) => {
    const response = await put({ ...body, versionId });

    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ error: { fields: [{ path: 'versionId' }] } });
  });
});

test('PUT con una versión vieja da 409 y conserva lo publicado', async () => {
  const first = await save('Primera', null);
  await save('Segunda', first);

  const response = await put({ versionId: first, content: contentTitled('Tercera') });

  expect(response.status).toBe(409);
  expect(await response.json()).toEqual({
    error: {
      code: 'conflict',
      message: 'Otra persona guardó cambios. Recargá para ver la última versión.',
    },
  });
  expect(await (await request('/api/content')).json()).toEqual(contentTitled('Segunda'));
});
