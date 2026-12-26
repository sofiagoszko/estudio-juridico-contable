import { NOINDEX } from '../config';
import { escapeHtml } from '../models/html';
import type { PageSeo } from '../services/seo-service';

const meta = (attribute: 'name' | 'property', key: string, value: string) =>
  `<meta ${attribute}="${key}" content="${escapeHtml(value)}">`;

export function withSeo(response: Response, seo: PageSeo, extraTags: string): Response {
  const tags = [
    extraTags,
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
    seo.structuredData ? jsonLd(seo.structuredData) : '',
  ].join('');

  return rewriteHead(response, tags, seo.title);
}

export function withNoindex(response: Response, title?: string): Response {
  return rewriteHead(response, meta('name', 'robots', NOINDEX), title);
}

// Dentro de <script> no valen las entidades de HTML: "<" se escapa como JSON para que ningún
// texto pueda cerrar la etiqueta.
const jsonLd = (data: Record<string, string>) =>
  `<script type="application/ld+json">${JSON.stringify(data).replaceAll('<', '\\u003c')}</script>`;

function rewriteHead(response: Response, tags: string, title?: string): Response {
  const rewriter = new HTMLRewriter().on('head', {
    element: (head) => {
      head.append(tags, { html: true });
    },
  });

  if (title !== undefined) {
    rewriter.on('title', {
      element: (element) => {
        element.setInnerContent(title, { html: false });
      },
    });
  }
  return rewriter.transform(response);
}
