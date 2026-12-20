import type { Context } from 'hono';
import type { AppEnv } from '../app-env';
import { createContentRepository } from '../repositories/content-repository';
import { createContentService } from '../services/content-service';
import { indexablePath, pageSeo } from '../services/seo-service';
import { withNoindex, withSeo } from './seo-html';

async function fetchAsset(assets: Fetcher, request: Request) {
  const response = await assets.fetch(request);
  return new Response(response.body, response);
}

const isHtml = (response: Response) =>
  response.headers.get('Content-Type')?.startsWith('text/html') ?? false;

export async function servePage(c: Context<AppEnv>) {
  const path = indexablePath(c.req.path);

  if (!path) {
    const response = await fetchAsset(c.env.ASSETS, c.req.raw);
    return isHtml(response) ? withNoindex(response) : response;
  }

  const request = new Request(c.req.raw);
  request.headers.delete('If-None-Match');
  request.headers.delete('If-Modified-Since');

  const response = await fetchAsset(c.env.ASSETS, request);
  if (!isHtml(response)) {
    return response;
  }
  response.headers.delete('ETag');

  const seo = await createContentService(createContentRepository(c.env.CONTENT)).getSeoOrDefault();
  return withSeo(response, pageSeo(seo, path, c.env.ALLOWED_ORIGIN));
}
