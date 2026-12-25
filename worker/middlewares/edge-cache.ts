import { defineMiddleware } from 'hono/handler';
import type { AppEnv } from '../app-env';

interface EdgeCache {
  match: (key: string) => Promise<Response | undefined>;
  put: (key: string, response: Response) => Promise<void>;
}

export const edgeCache = (openCache: () => EdgeCache = () => caches.default) =>
  defineMiddleware<AppEnv>(async (c, next) => {
    if (c.env.ENVIRONMENT !== 'production') {
      return next();
    }

    const cache = openCache();
    const key = new URL(c.req.path, c.req.url).href;
    const cached = await cache.match(key).catch(() => undefined);
    if (cached) {
      return new Response(cached.body, cached);
    }

    await next();
    if (c.res.ok) {
      await cache.put(key, c.res.clone()).catch(() => undefined);
    }
  });
