import type { Content } from '@shared/content/schema';
import type { Seccion } from '@shared/content/sections';
import { NOMBRE_ESTUDIO } from '@shared/sitio';
import { INDEXABLE_PATHS, MEDIA_PREFIX, PRIVACY_PATH } from '../config';

export interface PageSeo {
  title: string;
  description: string;
  url: string;
  image: string;
  structuredData?: Record<string, string>;
}

export interface SitemapEntry {
  url: string;
  updatedAt: string | null;
}

interface SectionDate {
  seccion: Seccion;
  updatedAt: string | null;
}

export function pageSeo(seo: Content['seo'], path: string, origin: string): PageSeo {
  const page = {
    title: seo.titulo,
    description: seo.descripcion,
    url: `${origin}${path}`,
    image: `${origin}${MEDIA_PREFIX}${seo.imagen}`,
  };

  if (path === PRIVACY_PATH) {
    return { ...page, title: `Política de privacidad – ${seo.titulo}` };
  }
  return {
    ...page,
    structuredData: {
      '@context': 'https://schema.org',
      '@type': 'ProfessionalService',
      name: NOMBRE_ESTUDIO,
      description: page.description,
      url: page.url,
      image: page.image,
    },
  };
}

export function sitemapEntries(sections: SectionDate[], origin: string): SitemapEntry[] {
  const latest = (isOfPage: (seccion: Seccion) => boolean) =>
    sections
      .flatMap(({ seccion, updatedAt }) => (updatedAt && isOfPage(seccion) ? [updatedAt] : []))
      .sort()
      .at(-1) ?? null;

  return INDEXABLE_PATHS.map((path) => ({
    url: `${origin}${path}`,
    updatedAt: latest((seccion) => (seccion === 'privacidad') === (path === PRIVACY_PATH)),
  }));
}
