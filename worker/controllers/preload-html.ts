import type { Content } from '@shared/content/schema';
import { PORTADA_MOVIL_MEDIA } from '@shared/media';
import { MEDIA_PREFIX } from '../config';
import { escapeHtml } from '../models/html';

const preloadImage = (key: string, media: string) =>
  `<link rel="preload" as="image" href="${escapeHtml(MEDIA_PREFIX + key)}" media="${media}" fetchpriority="high">`;

export const preloadHero = ({
  imagen,
  imagenMovil,
}: Pick<Content['portada'], 'imagen' | 'imagenMovil'>) =>
  preloadImage(imagenMovil, PORTADA_MOVIL_MEDIA) +
  preloadImage(imagen, `not all and ${PORTADA_MOVIL_MEDIA}`);
