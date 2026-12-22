import type { Seccion } from '@shared/content/sections';
import {
  ADMIN_HELP_PATH,
  ADMIN_PATH,
  ADMIN_SECTIONS,
  ADMIN_VERSIONS_PATH,
  adminSectionPath,
} from '@/config';

export const ADMIN_LABELS = {
  home: 'Inicio del panel',
  versions: 'Últimas versiones',
  help: 'Ayuda',
  notFound: 'Página no encontrada',
};

const SECTIONS_WITH_PAGES: readonly Seccion[] = ['servicios-juridicos', 'servicios-contables'];

export const PAGE_FOCUS_SELECTOR = '[data-page-focus]';

export const KEEP_FOCUS = { keepFocus: true };

export const keepsFocus = (state: unknown): boolean =>
  typeof state === 'object' && state !== null && 'keepFocus' in state && state.keepFocus === true;

export function adminPageTitle(pathname: string): string {
  const path = pathname.replace(/\/+$/, '');

  if (path === ADMIN_PATH) return ADMIN_LABELS.home;
  if (path === ADMIN_HELP_PATH) return ADMIN_LABELS.help;
  if (path === ADMIN_VERSIONS_PATH) return ADMIN_LABELS.versions;
  return (
    ADMIN_SECTIONS.find(({ seccion }) => isSectionPath(path, seccion))?.label ??
    ADMIN_LABELS.notFound
  );
}

function isSectionPath(path: string, seccion: Seccion): boolean {
  const base = adminSectionPath(seccion);
  return path === base || (SECTIONS_WITH_PAGES.includes(seccion) && path.startsWith(`${base}/`));
}
