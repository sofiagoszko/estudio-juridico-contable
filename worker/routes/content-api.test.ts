import { reset } from 'cloudflare:test';
import { env } from 'cloudflare:workers';
import { SECCIONES, type Seccion } from '@shared/content/sections';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { MAX_CONTENT_BYTES } from '../config';
import app from '../index';
import { ACCESS_AUD, ACCESS_TEAM_DOMAIN, jwks, signToken, USER_EMAIL } from '../test/access';
import {
  example,
  kvRecordingReads,
  kvWith,
  portadaTitled,
  publicExample,
  saveExample,
  storedKeys,
} from '../test/content';

const ALLOWED_ORIGIN = 'https://estudio.example';
const ADMIN_NAMES = JSON.stringify({ [USER_EMAIL]: 'Laura' });
const token = await signToken();

interface AdminSection {
  seccion: Seccion;
  data: unknown;
  hash: string;
}

beforeEach(() => {
  vi.spyOn(console, 'log').mockImplementation(() => undefined);
  vi.spyOn(globalThis, 'fetch').mockImplementation(() => Promise.resolve(Response.json(jwks)));
});

afterEach(async () => {
  vi.restoreAllMocks();
  await reset();
  await caches.default.delete('http://localhost/api/content');
});

const request = (path: string, init?: RequestInit, vars: Partial<Env> = {}) =>
  app.request(path, init, {
    ...env,
    ENVIRONMENT: 'production',
    ACCESS_TEAM_DOMAIN,
    ACCESS_AUD,
    ALLOWED_ORIGIN,
    ADMIN_NAMES,
    ...vars,
  });

const getAdmin = (path: string, vars: Partial<Env> = {}) =>
  request(`/api/admin${path}`, { headers: { 'Cf-Access-Jwt-Assertion': token } }, vars);

const put = (seccion: string, body: unknown, headers: Record<string, string> = {}) =>
  request(`/api/admin/content/${seccion}`, {
    method: 'PUT',
    headers: {
      'Cf-Access-Jwt-Assertion': token,
      'Content-Type': 'application/json',
      Origin: ALLOWED_ORIGIN,
      ...headers,
    },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });

async function adminSections() {
  const response = await getAdmin('/content');
  return (await response.json<{ secciones: AdminSection[] }>()).secciones;
}

async function hashOf(seccion: Seccion) {
  const section = (await adminSections()).find((each) => each.seccion === seccion);
  if (!section) {
    throw new Error(`Falta la sección ${seccion}`);
  }
  return section.hash;
}

async function save(seccion: Seccion, data: unknown) {
  const response = await put(seccion, { hash: await hashOf(seccion), data });
  expect(response.status).toBe(200);
  return (await response.json<{ hash: string }>()).hash;
}

describe('GET /api/content', () => {
  test('en local, sin datos guardados devuelve el ejemplo', async () => {
    const response = await request('/api/content', undefined, { ENVIRONMENT: 'local' });

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(publicExample);
  });

  test('no publica el teléfono de las profesionales, que sigue en el panel', async () => {
    await saveExample();

    const published = await (await request('/api/content')).text();
    const professionals = (await adminSections()).find(
      ({ seccion }) => seccion === 'profesionales',
    );

    expect(published).not.toContain('telefono');
    for (const { telefono } of Object.values(example.profesionales)) {
      expect(published).not.toContain(telefono);
    }
    expect(professionals?.data).toEqual(example.profesionales);
  });

  test('en producción, si falta guardar una sección da error en lugar del ejemplo, hasta que se guarda', async () => {
    await saveExample();
    await env.CONTENT.delete('content:profesionales:current');

    const incomplete = await request('/api/content');

    expect(incomplete.status).toBe(500);
    expect(await incomplete.json()).toEqual({
      error: {
        code: 'content_incomplete',
        message: 'Tuvimos un problema. Probá de nuevo en unos minutos.',
      },
    });

    await save('profesionales', example.profesionales);

    expect((await request('/api/content')).status).toBe(200);
  });

  test('arma el documento con lo guardado en cada sección', async () => {
    await saveExample();
    await save('portada', portadaTitled('Estudio nuevo'));

    const response = await request('/api/content');

    expect(response.headers.get('Cache-Control')).toBe('public, max-age=30');
    expect(await response.json()).toEqual({
      ...publicExample,
      portada: portadaTitled('Estudio nuevo'),
    });
  });

  test('la segunda lectura no toca KV y lleva sus propias cabeceras', async () => {
    await saveExample();
    const { kv, reads } = kvRecordingReads();
    const first = await request('/api/content', undefined, { CONTENT: kv });
    await first.text();
    const readsOfFirst = reads.length;

    const second = await request('/api/content', undefined, { CONTENT: kv });

    expect(readsOfFirst).toBeGreaterThan(0);
    expect(reads).toHaveLength(readsOfFirst);
    expect(await second.json()).toEqual(publicExample);
    expect(second.headers.get('X-Robots-Tag')).toBe('noindex, nofollow');
    expect(second.headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect(second.headers.get('X-Request-Id')).toBeTruthy();
    expect(second.headers.get('X-Request-Id')).not.toBe(first.headers.get('X-Request-Id'));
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

describe('GET /api/admin/me', () => {
  test('devuelve el mail y el nombre de ADMIN_NAMES', async () => {
    const response = await getAdmin('/me');

    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expect(await response.json()).toEqual({ email: USER_EMAIL, nombre: 'Laura' });
  });

  test('si el mail no está, el nombre es null', async () => {
    const response = await getAdmin('/me', { ADMIN_NAMES: '{"otra@example.com":"Otra"}' });

    expect(await response.json()).toEqual({ email: USER_EMAIL, nombre: null });
  });

  test('con ADMIN_NAMES mal formado responde 200 con nombre null y registra el error sin el secreto', async () => {
    const logError = vi.spyOn(console, 'error').mockImplementation(() => undefined);

    const response = await getAdmin('/me', { ADMIN_NAMES: `{"${USER_EMAIL}": "Laura"` });

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ email: USER_EMAIL, nombre: null });
    expect(logError).toHaveBeenCalledTimes(1);
    const line = String(logError.mock.calls[0]?.[0]);
    expect(JSON.parse(line)).toEqual({
      requestId: expect.any(String) as string,
      path: '/api/admin/me',
      errorCode: 'invalid_admin_names',
    });
    expect(line).not.toContain('Laura');
    expect(line).not.toContain(USER_EMAIL);
  });
});

describe('GET /api/admin/soporte', () => {
  test('devuelve el WhatsApp y el mail de SUPPORT_CONTACT', async () => {
    const response = await getAdmin('/soporte', {
      SUPPORT_CONTACT: '{"whatsapp":"5492215550000","email":"soporte@example.com"}',
    });

    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expect(await response.json()).toEqual({
      soporte: { whatsapp: '5492215550000', email: 'soporte@example.com' },
    });
  });

  test.each(['', '{"whatsapp":"221555","email":"soporte@example.com"}', '{"whatsapp"'])(
    'con SUPPORT_CONTACT inválido (%s) responde null y registra solo el código',
    async (SUPPORT_CONTACT) => {
      const logError = vi.spyOn(console, 'error').mockImplementation(() => undefined);

      const response = await getAdmin('/soporte', { SUPPORT_CONTACT });

      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({ soporte: null });
      expect(JSON.parse(String(logError.mock.calls[0]?.[0]))).toEqual({
        requestId: expect.any(String) as string,
        path: '/api/admin/soporte',
        errorCode: 'invalid_support_contact',
      });
    },
  );
});

describe('lectura del panel', () => {
  test('GET /api/admin/content/:seccion devuelve solo esa sección con su hash', async () => {
    const hash = await save('portada', portadaTitled('Estudio nuevo'));

    const response = await getAdmin('/content/portada');

    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expect(await response.json()).toEqual({
      seccion: 'portada',
      data: portadaTitled('Estudio nuevo'),
      hash,
    });
  });

  test('GET /api/admin/content/:seccion con una sección que no existe da 404', async () => {
    const response = await getAdmin('/content/inexistente');

    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({
      error: { code: 'not_found', message: 'No existe esa sección.' },
    });
  });

  test('GET /api/admin/content devuelve cada sección con sus datos y su hash', async () => {
    const response = await getAdmin('/content');
    const secciones = (await response.json<{ secciones: AdminSection[] }>()).secciones;

    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expect(secciones.map(({ seccion }) => seccion)).toEqual([...SECCIONES]);
    expect(secciones[0]).toEqual({
      seccion: 'portada',
      data: example.portada,
      hash: expect.stringMatching(/^[0-9a-f]{64}$/) as string,
    });
  });

  test('GET /api/admin/resumen refleja el último guardado de cada sección', async () => {
    await save('portada', portadaTitled('Primera'));
    await save('seo', { ...example.seo, titulo: 'Otro' });

    const response = await getAdmin('/resumen');
    const { secciones } = await response.json<{
      secciones: { seccion: Seccion; updatedAt: string | null; updatedBy: string | null }[];
    }>();

    expect(response.headers.get('Cache-Control')).toBe('no-store');
    for (const seccion of SECCIONES) {
      const saved = seccion === 'portada' || seccion === 'seo';
      expect(secciones.find((each) => each.seccion === seccion)).toEqual({
        seccion,
        updatedAt: saved ? (expect.stringMatching(/^\d{4}-\d{2}-\d{2}T.+Z$/) as string) : null,
        updatedBy: saved ? 'Laura' : null,
      });
    }
  });

  test('el resumen muestra el mail si la persona no está en ADMIN_NAMES', async () => {
    await save('portada', portadaTitled('Primera'));

    const response = await getAdmin('/resumen', { ADMIN_NAMES: '' });
    const { secciones } = await response.json<{ secciones: { updatedBy: string | null }[] }>();

    expect(secciones[0]?.updatedBy).toBe(USER_EMAIL);
  });

  test('GET /api/admin/versions filtra por sección, de más nueva a más vieja', async () => {
    await save('portada', portadaTitled('Primera'));
    await save('seo', { ...example.seo, titulo: 'Otro' });
    await save('portada', portadaTitled('Segunda'));

    const filtered = await (
      await getAdmin('/versions?seccion=portada')
    ).json<{
      versions: { seccion: Seccion; updatedBy: string }[];
    }>();
    const all = await (await getAdmin('/versions')).json<{ versions: { seccion: Seccion }[] }>();

    expect(filtered.versions).toHaveLength(2);
    expect(filtered.versions.every(({ seccion }) => seccion === 'portada')).toBe(true);
    expect(filtered.versions[0]).toEqual({
      versionId: expect.any(String) as string,
      seccion: 'portada',
      updatedAt: expect.any(String) as string,
      updatedBy: 'Laura',
    });
    expect(all.versions).toHaveLength(3);
  });

  test('GET /api/admin/versions con una sección que no existe da 400', async () => {
    const response = await getAdmin('/versions?seccion=inexistente');

    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({
      error: { fields: [{ path: 'seccion', message: 'Esa sección no existe.' }] },
    });
  });

  test.each([
    '/me',
    '/soporte',
    '/content',
    '/content/portada',
    '/resumen',
    '/versions',
    '/inexistente',
  ])('GET /api/admin%s sin sesión da 401 y no se guarda en caché', async (path) => {
    const response = await request(`/api/admin${path}`);

    expect(response.status).toBe(401);
    expect(response.headers.get('Cache-Control')).toBe('no-store');
  });
});

describe('PUT /api/admin/content/:seccion', () => {
  test('guarda la sección, responde el hash nuevo y no modifica las demás', async () => {
    const before = await adminSections();

    const hash = await save('portada', portadaTitled('Estudio nuevo'));

    const after = await adminSections();
    expect(after[0]).toEqual({ seccion: 'portada', data: portadaTitled('Estudio nuevo'), hash });
    expect(after.slice(1)).toEqual(before.slice(1));
  });

  test('un hash viejo da 409 y conserva lo publicado', async () => {
    const oldHash = await hashOf('portada');
    await save('portada', portadaTitled('Primera'));

    const response = await put('portada', { hash: oldHash, data: portadaTitled('Segunda') });

    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({
      error: {
        code: 'conflict',
        message:
          'Otra persona guardó cambios en esta sección. Recargá la sección para ver la última versión.',
      },
    });
    expect((await adminSections())[0]?.data).toEqual(portadaTitled('Primera'));
  });

  test('guardar otra sección no cambia el hash de esta', async () => {
    const portadaHash = await hashOf('portada');
    await save('seo', { ...example.seo, titulo: 'Otro' });

    const response = await put('portada', { hash: portadaHash, data: portadaTitled('Nuevo') });

    expect(response.status).toBe(200);
  });

  describe('rechaza sin guardar nada', () => {
    const body = { hash: 'a'.repeat(64), data: portadaTitled('Estudio nuevo') };

    afterEach(async () => {
      expect(await storedKeys()).toEqual([]);
    });

    test('una sección que no existe, con 404', async () => {
      const response = await put('inexistente', body);

      expect(response.status).toBe(404);
      expect(await response.json()).toEqual({
        error: { code: 'not_found', message: 'No existe esa sección.' },
      });
    });

    test('datos inválidos, con 400 y el detalle de cada campo', async () => {
      const response = await put('portada', {
        ...body,
        data: { ...portadaTitled(''), subtitulo: '' },
      });

      expect(response.status).toBe(400);
      expect(await response.json()).toEqual({
        error: {
          code: 'bad_request',
          message: 'Hay datos que corregir. Revisá los campos marcados.',
          fields: [
            { path: 'data.titulo', message: 'Completá el título de la portada.' },
            { path: 'data.subtitulo', message: 'Completá el subtítulo de la portada.' },
          ],
        },
      });
    });

    test.each([undefined, 'no-es-un-hash'])('el hash "%s", con 400', async (hash) => {
      const response = await put('portada', { ...body, hash });

      expect(response.status).toBe(400);
      expect(await response.json()).toMatchObject({ error: { fields: [{ path: 'hash' }] } });
    });

    test('un JSON mal formado, con 400', async () => {
      const response = await put('portada', '{');

      expect(response.status).toBe(400);
      expect(await response.json()).toEqual({
        error: { code: 'bad_request', message: 'No pudimos leer los datos enviados.' },
      });
    });

    test('un cuerpo gigante, con 413', async () => {
      const response = await put('portada', ' '.repeat(MAX_CONTENT_BYTES + 1));

      expect(response.status).toBe(413);
    });

    test('una petición sin sesión, con 401', async () => {
      expect((await put('portada', body, { 'Cf-Access-Jwt-Assertion': '' })).status).toBe(401);
    });

    test('otro origen, con 403', async () => {
      expect((await put('portada', body, { Origin: 'https://malicioso.example' })).status).toBe(
        403,
      );
    });

    test('un cuerpo que no es JSON, con 415', async () => {
      expect((await put('portada', body, { 'Content-Type': 'text/plain' })).status).toBe(415);
    });

    test('el PUT del documento completo ya no existe', async () => {
      const response = await request('/api/admin/content', {
        method: 'PUT',
        headers: {
          'Cf-Access-Jwt-Assertion': token,
          'Content-Type': 'application/json',
          Origin: ALLOWED_ORIGIN,
        },
        body: JSON.stringify({ versionId: null, content: example }),
      });

      expect(response.status).toBe(404);
    });
  });
});
