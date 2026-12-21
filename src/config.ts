import type { Seccion } from '@shared/content/sections';

export const CONTENT_API_PATH = '/api/content';
export const FALLBACK_CONTACT_EMAIL = 'contacto@example.com';

export const HEADER_SOLID_AFTER_PX = 24;

export const DESKTOP_MEDIA_QUERY = '(min-width: 61.3125rem)';

export const DROPDOWN_CLOSE_DELAY_MS = 180;
export const DROPDOWN_IGNORE_CLICK_AFTER_HOVER_MS = 700;

export const COPY_FEEDBACK_MS = 4000;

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
export const ADMIN_VERSIONS_PATH = `${ADMIN_PATH}/versiones`;
export const ADMIN_SIDEBAR_STORAGE_KEY = 'panel:barra-plegada';
export const ADMIN_TIME_ZONE = 'America/Argentina/Buenos_Aires';

export const ADMIN_SECTIONS = [
  { seccion: 'portada', label: 'Portada' },
  { seccion: 'servicios-juridicos', label: 'Servicios jurídicos' },
  { seccion: 'servicios-contables', label: 'Servicios contables' },
  { seccion: 'nosotras', label: 'Sobre nosotras' },
  { seccion: 'profesionales', label: 'Profesionales' },
  { seccion: 'contacto-pie', label: 'Contacto y pie' },
  { seccion: 'seo', label: 'SEO' },
  { seccion: 'privacidad', label: 'Privacidad' },
] as const satisfies readonly { seccion: Seccion; label: string }[];

export const adminSectionPath = (seccion: Seccion) => `${ADMIN_PATH}/${seccion}`;
