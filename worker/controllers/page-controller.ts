import type { Context } from 'hono';
import type { AppEnv } from '../app-env';
import {
  BUILD_ASSETS_PREFIX,
  IMMUTABLE_CACHE_CONTROL,
  NOT_FOUND_TITLE,
  PRIVACY_PATH,
} from '../config';
import { notFound } from '../models/app-error';
import { indexablePath, isAdminPath } from '../models/page-path';
import { createContentRepository } from '../repositories/content-repository';
import { createContentService } from '../services/content-service';
import { pageSeo } from '../services/seo-service';
import { preloadHero } from './preload-html';
import { withNoindex, withSeo } from './seo-html';

const isHtml = (response: Response) =>
  response.headers.get('Content-Type')?.startsWith('text/html') ?? false;

async function fetchIndexHtml(c: Context<AppEnv>, status?: number) {
  const response = await c.env.ASSETS.fetch(new Request(new URL('/', c.req.url)));
  const headers = new Headers(response.headers);
  headers.delete('ETag');
  return new Response(response.body, { status: status ?? response.status, headers });
}

export async function servePage(c: Context<AppEnv>) {
  const path = indexablePath(c.req.path);
  if (path) {
    const response = await fetchIndexHtml(c);
    if (!isHtml(response)) {
      return response;
    }
    const service = createContentService(createContentRepository(c.env.CONTENT));
    const [seo, portada] = await Promise.all([
      service.getSeoOrDefault(),
      path === PRIVACY_PATH ? null : service.getPortadaOrNull(),
    ]);
    return withSeo(
      response,
      pageSeo(seo, path, c.env.ALLOWED_ORIGIN),
      portada ? preloadHero(portada) : '',
    );
  }

  if (isAdminPath(c.req.path)) {
    return withNoindex(await fetchIndexHtml(c));
  }

  const isBuildAsset = c.req.path.startsWith(BUILD_ASSETS_PREFIX);
  const file = await c.env.ASSETS.fetch(c.req.raw);
  if (file.status !== 404) {
    const response = new Response(file.body, file);
    if (isBuildAsset && file.ok) {
      response.headers.set('Cache-Control', IMMUTABLE_CACHE_CONTROL);
    }
    return response;
  }
  if (isBuildAsset) {
    throw notFound();
  }
  return withNoindex(await fetchIndexHtml(c, 404), NOT_FOUND_TITLE);
}
