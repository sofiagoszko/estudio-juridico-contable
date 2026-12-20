export const CONTENT_API_PATH = '/api/content';
export const FALLBACK_CONTACT_EMAIL = 'contacto@example.com';

export const HEADER_SOLID_AFTER_PX = 24;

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
