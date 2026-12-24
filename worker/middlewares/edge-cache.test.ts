import { env } from 'cloudflare:workers';
import { Hono } from 'hono';
import { describe, expect, test, vi } from 'vitest';
import type { AppEnv } from '../app-env';
import { edgeCache } from './edge-cache';

function memoryCache() {
  const stored = new Map<string, Response>();
  return {
    stored,
    match: (key: string) => Promise.resolve(stored.get(key)?.clone()),
    put: (key: string, response: Response) => {
      stored.set(key, response);
      return Promise.resolve();
    },
  };
}

function appWith(cache: ReturnType<typeof memoryCache>, respond: () => Response) {
  const app = new Hono<AppEnv>().get(
    '/datos',
    edgeCache(() => cache),
    respond,
  );
  return (path: string, ENVIRONMENT: Env['ENVIRONMENT'] = 'production') =>
    app.request(path, undefined, { ...env, ENVIRONMENT });
}

describe('edgeCache', () => {
  test('la segunda petición sale de la caché, aunque cambie la query', async () => {
    const respond = vi.fn(() => Response.json({ ok: true }));
    const get = appWith(memoryCache(), respond);

    await get('/datos');
    const second = await get('/datos?x=1');

    expect(await second.json()).toEqual({ ok: true });
    expect(respond).toHaveBeenCalledOnce();
  });

  test('un error no se guarda', async () => {
    const cache = memoryCache();
    const get = appWith(cache, () => new Response('error', { status: 500 }));

    expect((await get('/datos')).status).toBe(500);
    expect(cache.stored.size).toBe(0);
  });

  test('fuera de producción no usa la caché', async () => {
    const cache = memoryCache();
    const get = appWith(cache, () => Response.json({ ok: true }));

    await get('/datos', 'local');

    expect(cache.stored.size).toBe(0);
  });

  test('si la caché falla, responde igual', async () => {
    const broken = {
      ...memoryCache(),
      match: () => Promise.reject(new Error('caché caída')),
      put: () => Promise.reject(new Error('caché caída')),
    };
    const get = appWith(broken, () => Response.json({ ok: true }));

    expect((await get('/datos')).status).toBe(200);
  });
});
