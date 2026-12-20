import type { Content } from '@shared/content/schema';
import { INDEXABLE_PATHS, MEDIA_PREFIX, PRIVACY_PATH } from '../config';

export interface PageSeo {
  title: string;
  description: string;
  url: string;
  image: string;
}

export function indexablePath(path: string): string | undefined {
  const normalized = path.length > 1 ? path.replace(/\/$/, '') : path;
  return INDEXABLE_PATHS.find((indexable) => indexable === normalized);
}

export function pageSeo(seo: Content['seo'], path: string, origin: string): PageSeo {
  return {
    title: path === PRIVACY_PATH ? `Política de privacidad – ${seo.titulo}` : seo.titulo,
    description: seo.descripcion,
    url: `${origin}${path}`,
    image: `${origin}${MEDIA_PREFIX}${seo.imagen}`,
  };
}
