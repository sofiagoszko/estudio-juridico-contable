import type { Seccion } from '@shared/content/sections';
import type { UsoImagen } from '@shared/media';

export const CONTENT_API_PATH = '/api/content';
export const FALLBACK_CONTACT_EMAIL = 'contacto@example.com';

export const REQUEST_TIMEOUTS_MS = {
  read: 15_000,
  save: 30_000,
  contact: 45_000,
  upload: 60_000,
};
export const TURNSTILE_LOAD_TIMEOUT_MS = 15_000;
export const TURNSTILE_LOAD_MARGIN = '1000px 0px';

export const HEADER_SOLID_AFTER_PX = 24;

export const DESKTOP_MEDIA_QUERY = '(min-width: 61.3125rem)';

export const DROPDOWN_CLOSE_DELAY_MS = 180;
export const DROPDOWN_IGNORE_CLICK_AFTER_HOVER_MS = 700;

export const COPY_FEEDBACK_MS = 4000;

const TURNSTILE_TEST_SITE_KEY = '1x00000000000000000000AA';
// Pendiente: la clave del widget real (docs/implementacion.md). Vacía, el formulario publicado no se puede enviar.
const TURNSTILE_PRODUCTION_SITE_KEY = '';
export const TURNSTILE_SITE_KEY = import.meta.env.DEV
  ? TURNSTILE_TEST_SITE_KEY
  : TURNSTILE_PRODUCTION_SITE_KEY;
export const TURNSTILE_SCRIPT_URL =
  'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

export const AREA_OPTIONS = [
  { area: 'juridica', label: 'Jurídica' },
  { area: 'contable', label: 'Contable' },
] as const;

export const CONTACT_AREAS = [
  { area: 'juridica', title: 'Área jurídica', shortLabel: 'Jurídico' },
  { area: 'contable', title: 'Área contable', shortLabel: 'Contable' },
] as const;

export const ADMIN_PATH = '/admin';
export const ADMIN_API_PATH = '/api/admin';
export const ADMIN_LOGOUT_PATH = '/cdn-cgi/access/logout';
export const ADMIN_HELP_PATH = `${ADMIN_PATH}/ayuda`;
export const ADMIN_SIDEBAR_STORAGE_KEY = 'panel:barra-plegada';

export const ADMIN_SECTIONS = [
  { seccion: 'portada', label: 'Portada' },
  { seccion: 'servicios-juridicos', label: 'Servicios jurídicos' },
  { seccion: 'servicios-contables', label: 'Servicios contables' },
  { seccion: 'nosotras', label: 'Sobre nosotras' },
  { seccion: 'profesionales', label: 'Profesionales' },
  { seccion: 'contacto-footer', label: 'Contacto y footer' },
  { seccion: 'seo', label: 'SEO' },
  { seccion: 'privacidad', label: 'Privacidad' },
  { seccion: 'aviso-legal', label: 'Aviso legal' },
] as const satisfies readonly { seccion: Seccion; label: string }[];

export const adminSectionPath = (seccion: Seccion) => `${ADMIN_PATH}/${seccion}`;

export const RICH_TEXT_FORMATS = [
  { label: 'Negrita', kind: 'mark', name: 'bold' },
  { label: 'Cursiva', kind: 'mark', name: 'italic' },
  { label: 'Título', kind: 'node', name: 'heading', attrs: { level: 2 } },
  { label: 'Subtítulo', kind: 'node', name: 'heading', attrs: { level: 3 } },
  { label: 'Lista numerada', kind: 'list', name: 'orderedList' },
  { label: 'Lista', kind: 'list', name: 'bulletList' },
] as const;

export const LINK_PREVIEW_CLOSE_DELAY_MS = 300;
export const LINK_PREVIEW_MIN_WIDTH_PX = 240;

export const ACCEPTED_IMAGE_TYPES = ['image/jpeg', 'image/png'];
export const MAX_SOURCE_IMAGE_MB = 30;
export const MAX_SOURCE_IMAGE_BYTES = MAX_SOURCE_IMAGE_MB * 1024 * 1024;
export const IMAGE_QUALITY_STEPS = [0.85, 0.75, 0.6];
export const CROP_PREVIEW_WIDTH = 960;
export const CROP_KEY_STEP = 0.05;

export const MIN_SOURCE_SCALE: Record<UsoImagen, number> = {
  portada: 0.64,
  'portada-movil': 0.64,
  profesional: 2 / 3,
  seo: 2 / 3,
};

export const PREVIEW_VIEWPORTS = {
  computadora: { width: 1440, height: 900 },
  celular: { width: 390, height: 844 },
};

// Algunas apps no muestran WebP al compartir un enlace, así que la imagen de SEO va en JPG.
export const IMAGE_FORMAT_BY_USE: Record<UsoImagen, 'image/webp' | 'image/jpeg'> = {
  portada: 'image/webp',
  'portada-movil': 'image/webp',
  profesional: 'image/webp',
  seo: 'image/jpeg',
};
