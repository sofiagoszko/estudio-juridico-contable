import { NOINDEX } from '../config';
import type { PageSeo } from '../services/seo-service';

const HTML_ENTITIES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (char) => HTML_ENTITIES[char] ?? char);

const meta = (attribute: 'name' | 'property', key: string, value: string) =>
  `<meta ${attribute}="${key}" content="${escapeHtml(value)}">`;

export function withSeo(response: Response, seo: PageSeo): Response {
  const tags = [
    meta('name', 'description', seo.description),
    meta('property', 'og:type', 'website'),
    meta('property', 'og:locale', 'es_AR'),
    meta('property', 'og:title', seo.title),
    meta('property', 'og:description', seo.description),
    meta('property', 'og:image', seo.image),
    meta('property', 'og:url', seo.url),
    meta('name', 'twitter:card', 'summary_large_image'),
    meta('name', 'twitter:title', seo.title),
    meta('name', 'twitter:description', seo.description),
    meta('name', 'twitter:image', seo.image),
    `<link rel="canonical" href="${escapeHtml(seo.url)}">`,
  ].join('');

  return new HTMLRewriter()
    .on('title', {
      element: (title) => {
        title.setInnerContent(seo.title, { html: false });
      },
    })
    .on('head', {
      element: (head) => {
        head.append(tags, { html: true });
      },
    })
    .transform(response);
}

export function withNoindex(response: Response): Response {
  return new HTMLRewriter()
    .on('head', {
      element: (head) => {
        head.append(meta('name', 'robots', NOINDEX), { html: true });
      },
    })
    .transform(response);
}
