import type { Content } from '@shared/content/schema';
import type { Seccion } from '@shared/content/sections';
import { NOMBRE_ESTUDIO } from '@shared/sitio';
import { HOME_PATH, INDEXABLE_PATHS, LEGAL_PAGES, MEDIA_PREFIX } from '../config';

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

  const legalPage = LEGAL_PAGES.find((legal) => legal.path === path);
  if (legalPage) {
    return { ...page, title: `${legalPage.title} – ${seo.titulo}` };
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
  const latestOf = (path: string) =>
    sections
      .flatMap(({ seccion, updatedAt }) =>
        updatedAt && pagePathOf(seccion) === path ? [updatedAt] : [],
      )
      .sort()
      .at(-1) ?? null;

  return INDEXABLE_PATHS.map((path) => ({
    url: `${origin}${path}`,
    updatedAt: latestOf(path),
  }));
}

const pagePathOf = (seccion: Seccion): string =>
  LEGAL_PAGES.find((legal) => legal.seccion === seccion)?.path ?? HOME_PATH;
