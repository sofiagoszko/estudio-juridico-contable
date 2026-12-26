import type { Context } from 'hono';
import type { AppEnv } from '../app-env';
import { notFound } from '../models/app-error';
import { escapeHtml } from '../models/html';
import { createContentRepository } from '../repositories/content-repository';
import { createContentService } from '../services/content-service';
import { type SitemapEntry, sitemapEntries } from '../services/seo-service';

export async function getSitemap(c: Context<AppEnv>) {
  const { ENVIRONMENT, ALLOWED_ORIGIN, CONTENT } = c.env;
  if (ENVIRONMENT !== 'production' || !ALLOWED_ORIGIN) {
    throw notFound();
  }

  const summary = await createContentService(createContentRepository(CONTENT)).getSummary();
  return c.body(toXml(sitemapEntries(summary, ALLOWED_ORIGIN)), 200, {
    'Content-Type': 'application/xml; charset=UTF-8',
  });
}

function toXml(entries: SitemapEntry[]): string {
  const urls = entries.map(({ url, updatedAt }) => {
    const lastmod = updatedAt ? `<lastmod>${escapeHtml(updatedAt)}</lastmod>` : '';
    return `<url><loc>${escapeHtml(url)}</loc>${lastmod}</url>`;
  });

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join('')}</urlset>\n`;
}
