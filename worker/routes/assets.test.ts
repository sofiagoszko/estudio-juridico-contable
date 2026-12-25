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
  const fetchAsset = vi.fn<(request: Request) => Promise<Response>>(({ url }) =>
    Promise.resolve(
      new URL(url).pathname === '/' ? indexHtml() : new Response(null, { status: 404 }),
    ),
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

async function saveImages(imagen: string, imagenMovil: string) {
  const repository = createContentRepository(env.CONTENT);
  const { hash } = await repository.getSection('portada');
  const portada = { ...example.portada, imagen, imagenMovil };
  return repository.saveSection('portada', portada, hash, 'editora@example.com');
}

describe('Precarga', () => {
  test('el inicio precarga la foto de portada de cada tamaño', async () => {
    await saveImages('portada/a.webp', 'portada-movil/b.webp');

    const { html } = await request('/');

    expect(html).toContain('href="/media/portada-movil/b.webp" media="(max-width: 45rem)"');
    expect(html).toContain('href="/media/portada/a.webp" media="not all and (max-width: 45rem)"');
  });

  test.each(['/privacidad', '/aviso-legal', '/admin', '/no-existe'])(
    '%s no precarga nada',
    async (path) => {
      const { html } = await request(path);

      expect(html).not.toContain('rel="preload"');
    },
  );

  test('con KV caído, el inicio se sirve sin precargar la foto', async () => {
    const { response, html } = await request('/', {
      CONTENT: kvWith({ get: () => Promise.reject(new Error('KV caído')) }),
    });

    expect(response.status).toBe(200);
    expect(html).not.toContain('as="image"');
  });
});

describe('Caché de los archivos', () => {
  const serving = (response: () => Response) => ({
    ASSETS: {
      fetch: () => Promise.resolve(response()),
      connect: () => {
        throw new Error('Los archivos estáticos no usan connect');
      },
    },
  });
  const file = () =>
    new Response('archivo', { headers: { 'Cache-Control': 'public, max-age=0, must-revalidate' } });

  test('los del build se guardan un año: su nombre cambia con el contenido', async () => {
    const { response } = await request('/assets/index-abc123.js', serving(file));

    expect(response.headers.get('Cache-Control')).toBe('public, max-age=31536000, immutable');
  });

  test('los demás conservan la caché de Cloudflare', async () => {
    const { response } = await request('/logo.webp', serving(file));

    expect(response.headers.get('Cache-Control')).toBe('public, max-age=0, must-revalidate');
  });

  test('un error al servir un archivo del build no se guarda', async () => {
    const { response } = await request(
      '/assets/index-abc123.js',
      serving(() => new Response('error', { status: 500 })),
    );

    expect(response.headers.get('Cache-Control')).toBeNull();
  });
});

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

  test.each([
    ['/privacidad', '/privacidad', 'Política de privacidad'],
    ['/privacidad/', '/privacidad', 'Política de privacidad'],
    ['/aviso-legal', '/aviso-legal', 'Aviso legal'],
    ['/aviso-legal/', '/aviso-legal', 'Aviso legal'],
  ])('en %s, el título y el canonical son los de esa página', async (path, canonical, title) => {
    const { response, html } = await request(path);

    expect(response.status).toBe(200);
    expect(html).toContain(`<title>${title} – ${example.seo.titulo}</title>`);
    expect(html).toContain(`<link rel="canonical" href="${ORIGIN}${canonical}">`);
    expect(html).toContain(`<meta property="og:url" content="${ORIGIN}${canonical}">`);
  });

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

  test('lee de KV solo lo que usa cada página', async () => {
    await saveSeo({ titulo: 'Estudio Pérez' });
    await saveImages('portada/a.webp', 'portada-movil/a.webp');
    const home = kvRecordingReads();
    const privacy = kvRecordingReads();

    await request('/', { CONTENT: home.kv });
    await request('/privacidad', { CONTENT: privacy.kv });

    expect(home.reads.sort()).toEqual(['content:portada:current', 'content:seo:current']);
    expect(privacy.reads).toEqual(['content:seo:current']);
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

describe('Datos estructurados', () => {
  const JSON_LD = /<script type="application\/ld\+json">(.*?)<\/script>/s;

  test('la portada describe al estudio con los datos del SEO', async () => {
    const { html } = await request('/');

    expect(JSON.parse(JSON_LD.exec(html)?.[1] ?? '')).toEqual({
      '@context': 'https://schema.org',
      '@type': 'ProfessionalService',
      name: 'Estudio Integral Jurídico-Contable',
      description: example.seo.descripcion,
      url: `${ORIGIN}/`,
      image: `${ORIGIN}/media/${example.seo.imagen}`,
    });
  });

  test('una descripción con </script> no puede cerrar la etiqueta', async () => {
    const descripcion = 'Estudio </script><script>alert(1)</script><!-- fin';
    await saveSeo({ descripcion });

    const { html } = await request('/');
    const json = JSON_LD.exec(html)?.[1] ?? '';

    expect(json).not.toContain('<');
    expect(JSON.parse(json)).toMatchObject({ description: descripcion });
    expect(html).not.toContain('<script>');
  });

  test.each(['/privacidad', '/aviso-legal', '/admin', '/no-existe'])(
    '%s no los lleva',
    async (path) => {
      const { html } = await request(path);

      expect(html).not.toContain('ld+json');
    },
  );
});

describe('Direcciones que no existen', () => {
  test.each(['/no-existe', '/privacidad/vieja', '/administracion', '/foto.png'])(
    '%s responde 404 con la página del sitio y su propio título',
    async (path) => {
      const { response, html } = await request(path);

      expect(response.status).toBe(404);
      expect(html).toContain('<title>Página no encontrada</title>');
      expect(html).toContain('<div id="root">');
    },
  );

  test('un archivo del build que ya no está responde 404 en JSON, nunca HTML', async () => {
    const { response, html } = await request('/assets/AdminApp-viejo.js');

    expect(response.status).toBe(404);
    expect(response.headers.get('Content-Type')).toContain('application/json');
    expect(html).toContain('"code":"not_found"');
  });

  test.each(['/', '/no-existe'])('un POST a %s responde 404 en JSON', async (path) => {
    const { response, fetchAsset } = await request(path, {}, { method: 'POST' });

    expect(response.status).toBe(404);
    expect(response.headers.get('Content-Type')).toContain('application/json');
    expect(fetchAsset).not.toHaveBeenCalled();
  });

  test.each(['/admin', '/admin/servicios-juridicos'])('%s responde 200', async (path) => {
    const { response } = await request(path);

    expect(response.status).toBe(200);
  });
});

describe('Sitemap', () => {
  test('lista las tres páginas, cada una con la fecha de su último cambio', async () => {
    await saveSeo({ titulo: 'Estudio Pérez' });
    const repository = createContentRepository(env.CONTENT, {
      now: () => new Date('2030-01-01T00:00:00.000Z'),
    });
    const { hash } = await repository.getSection('aviso-legal');
    await repository.saveSection('aviso-legal', example.privacidad, hash, 'editora@example.com');
    const [stored] = await repository.listVersions('seo', 1);

    const { response, html } = await request('/sitemap.xml');

    expect(response.status).toBe(200);
    expect(response.headers.get('Content-Type')).toContain('application/xml');
    expect(html).toContain(
      `<url><loc>${ORIGIN}/</loc><lastmod>${stored?.updatedAt}</lastmod></url>`,
    );
    expect(html).toContain(`<url><loc>${ORIGIN}/privacidad</loc></url>`);
    expect(html).toContain(
      `<url><loc>${ORIGIN}/aviso-legal</loc><lastmod>2030-01-01T00:00:00.000Z</lastmod></url>`,
    );
    expect(html).not.toContain('editora@example.com');
  });

  test.each([{ ENVIRONMENT: 'local' }, { ALLOWED_ORIGIN: '' }])(
    'con %o no existe',
    async (vars) => {
      const { response } = await request('/sitemap.xml', vars);

      expect(response.status).toBe(404);
    },
  );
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

  test.each(['/admin', '/api/content'])(
    '%s lleva X-Robots-Tag también en producción',
    async (path) => {
      const { response } = await request(path);

      expect(response.headers.get('X-Robots-Tag')).toBe('noindex, nofollow');
    },
  );

  test.each(['/', '/privacidad', '/api/health', '/api/inexistente', '/media/no-existe.webp'])(
    'fuera de producción, %s lleva X-Robots-Tag',
    async (path) => {
      const { response } = await request(path, { ENVIRONMENT: 'local' });

      expect(response.headers.get('X-Robots-Tag')).toBe('noindex, nofollow');
    },
  );

  test.each(['/', '/privacidad', '/aviso-legal'])(
    'en producción, %s se puede indexar',
    async (path) => {
      const { response } = await request(path);

      expect(response.headers.get('X-Robots-Tag')).toBeNull();
    },
  );

  const ROBOTS = 'User-agent: *\nAllow: /api/content\nDisallow: /admin\nDisallow: /api\n';

  test('en producción, robots.txt bloquea el panel y la API, salvo el contenido, y anuncia el sitemap', async () => {
    const { response, html } = await request('/robots.txt');

    expect(response.headers.get('Content-Type')).toContain('text/plain');
    expect(html).toBe(`${ROBOTS}\nSitemap: ${ORIGIN}/sitemap.xml\n`);
  });

  test('sin dominio configurado, robots.txt no anuncia el sitemap', async () => {
    const { html } = await request('/robots.txt', { ALLOWED_ORIGIN: '' });

    expect(html).toBe(ROBOTS);
  });

  test.each(['local', '', 'produccion'])(
    'con ENVIRONMENT "%s", robots.txt bloquea todo',
    async (environment) => {
      const { html } = await request('/robots.txt', { ENVIRONMENT: environment });

      expect(html).toBe('User-agent: *\nDisallow: /\n');
    },
  );
});
