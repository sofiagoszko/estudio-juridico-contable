import { reset } from 'cloudflare:test';
import { env } from 'cloudflare:workers';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import app from '../index';
import { createContentRepository } from '../repositories/content-repository';
import { example, kvRecordingReads, kvWith } from '../test/content';

const ORIGIN = 'https://estudio.example';
const INDEX_HTML =
  '<!doctype html><html lang="es-AR"><head><meta charset="UTF-8"><title>Por defecto</title></head><body><div id="root"></div></body></html>';

const indexHtml = () =>
  new Response(INDEX_HTML, { headers: { 'Content-Type': 'text/html', ETag: '"v1"' } });

beforeEach(() => {
  vi.spyOn(console, 'log').mockImplementation(() => undefined);
});

afterEach(async () => {
  vi.restoreAllMocks();
  await reset();
});

async function request(path: string, vars: Partial<Env> = {}, init?: RequestInit) {
  const fetchAsset = vi.fn<(request: Request) => Promise<Response>>(() =>
    Promise.resolve(indexHtml()),
  );
  const ASSETS = {
    fetch: fetchAsset,
    connect: () => {
      throw new Error('Los archivos estáticos no usan connect');
    },
  };
  const response = await app.request(path, init, {
    ...env,
    ENVIRONMENT: 'production',
    ALLOWED_ORIGIN: ORIGIN,
    ASSETS,
    ...vars,
  });

  return { response, html: await response.text(), fetchAsset };
}

async function saveSeo(seo: Partial<typeof example.seo>) {
  const repository = createContentRepository(env.CONTENT);
  const { hash } = await repository.getSection('seo');
  return repository.saveSection('seo', { ...example.seo, ...seo }, hash, 'editora@example.com');
}

describe('SEO del HTML', () => {
  test('la portada lleva título, descripción, Open Graph, Twitter y canonical del contenido', async () => {
    await saveSeo({
      titulo: 'Estudio Pérez',
      descripcion: 'Abogacía y contabilidad en La Plata.',
      imagen: 'seo/vista-previa.jpg',
    });

    const { response, html } = await request('/');

    expect(response.status).toBe(200);
    expect(html).toContain('<title>Estudio Pérez</title>');
    expect(html).not.toContain('Por defecto');
    for (const tag of [
      '<meta name="description" content="Abogacía y contabilidad en La Plata.">',
      '<meta property="og:type" content="website">',
      '<meta property="og:locale" content="es_AR">',
      '<meta property="og:title" content="Estudio Pérez">',
      '<meta property="og:description" content="Abogacía y contabilidad en La Plata.">',
      `<meta property="og:image" content="${ORIGIN}/media/seo/vista-previa.jpg">`,
      `<meta property="og:url" content="${ORIGIN}/">`,
      '<meta name="twitter:card" content="summary_large_image">',
      '<meta name="twitter:title" content="Estudio Pérez">',
      '<meta name="twitter:description" content="Abogacía y contabilidad en La Plata.">',
      `<meta name="twitter:image" content="${ORIGIN}/media/seo/vista-previa.jpg">`,
      `<link rel="canonical" href="${ORIGIN}/">`,
    ]) {
      expect(html).toContain(tag);
    }
    expect(html).not.toContain('noindex');
  });

  test.each(['/privacidad', '/privacidad/'])(
    'en %s, el título y el canonical son los de la política',
    async (path) => {
      const { html } = await request(path);

      expect(html).toContain(`<title>Política de privacidad – ${example.seo.titulo}</title>`);
      expect(html).toContain(`<link rel="canonical" href="${ORIGIN}/privacidad">`);
      expect(html).toContain(`<meta property="og:url" content="${ORIGIN}/privacidad">`);
    },
  );

  test('un título con HTML sale escapado', async () => {
    await saveSeo({ titulo: 'A&B "<script>alert(1)</script>' });

    const { html } = await request('/');

    expect(html).not.toContain('<script>');
    expect(html).toContain('<title>A&amp;B "&lt;script&gt;alert(1)&lt;/script&gt;</title>');
    expect(html).toContain(
      '<meta property="og:title" content="A&amp;B &quot;&lt;script&gt;alert(1)&lt;/script&gt;">',
    );
  });

  test('sin datos guardados usa el SEO del contenido de ejemplo', async () => {
    const { html } = await request('/');

    expect(html).toContain(`<title>${example.seo.titulo}</title>`);
  });

  test('con KV caído sirve la página con los valores por defecto, sin error', async () => {
    const { response, html } = await request('/', {
      CONTENT: kvWith({ get: () => Promise.reject(new Error('KV caído')) }),
    });

    expect(response.status).toBe(200);
    expect(html).toContain(`<title>${example.seo.titulo}</title>`);
    expect(html).toContain(`<meta name="description" content="${example.seo.descripcion}">`);
  });

  test('con un SEO guardado que ya no valida, usa los valores por defecto', async () => {
    await env.CONTENT.put(
      'content:seo:current',
      JSON.stringify({ seccion: 'seo', hash: 'viejo', data: { titulo: '' } }),
    );

    const { response, html } = await request('/');

    expect(response.status).toBe(200);
    expect(html).toContain(`<title>${example.seo.titulo}</title>`);
  });

  test('lee solo la clave de la sección seo', async () => {
    await saveSeo({ titulo: 'Estudio Pérez' });
    const { kv, reads } = kvRecordingReads();

    const { html } = await request('/', { CONTENT: kv });

    expect(html).toContain('<title>Estudio Pérez</title>');
    expect(reads).toEqual(['content:seo:current']);
  });

  test('pide index.html sin condiciones y responde sin ETag, para no servir metas viejas', async () => {
    const { response, fetchAsset } = await request(
      '/',
      {},
      { headers: { 'If-None-Match': '"v1"' } },
    );

    expect(fetchAsset.mock.calls[0]?.[0].headers.get('If-None-Match')).toBeNull();
    expect(response.headers.get('ETag')).toBeNull();
  });
});

describe('Indexación', () => {
  test.each(['/admin', '/admin/servicios', '/no-existe'])(
    '%s lleva noindex y ningún dato de SEO, también en producción',
    async (path) => {
      const { html } = await request(path);

      expect(html).toContain('<meta name="robots" content="noindex, nofollow">');
      expect(html).not.toContain('canonical');
      expect(html).not.toContain('og:title');
    },
  );

  test('/admin lleva X-Robots-Tag también en producción', async () => {
    const { response } = await request('/admin');

    expect(response.headers.get('X-Robots-Tag')).toBe('noindex, nofollow');
  });

  test.each(['/', '/privacidad', '/api/health', '/api/inexistente', '/media/no-existe.webp'])(
    'fuera de producción, %s lleva X-Robots-Tag',
    async (path) => {
      const { response } = await request(path, { ENVIRONMENT: 'local' });

      expect(response.headers.get('X-Robots-Tag')).toBe('noindex, nofollow');
    },
  );

  test.each(['/', '/privacidad'])('en producción, %s se puede indexar', async (path) => {
    const { response } = await request(path);

    expect(response.headers.get('X-Robots-Tag')).toBeNull();
  });

  test('en producción, robots.txt permite indexar salvo el panel y la API', async () => {
    const { response, html } = await request('/robots.txt');

    expect(response.headers.get('Content-Type')).toContain('text/plain');
    expect(html).toBe('User-agent: *\nDisallow: /admin\nDisallow: /api\n');
  });

  test.each(['local', '', 'produccion'])(
    'con ENVIRONMENT "%s", robots.txt bloquea todo',
    async (environment) => {
      const { html } = await request('/robots.txt', { ENVIRONMENT: environment });

      expect(html).toBe('User-agent: *\nDisallow: /\n');
    },
  );
});
