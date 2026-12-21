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

export function adminPageTitle(pathname: string): string {
  const path = pathname.replace(/\/+$/, '');

  if (path === ADMIN_PATH) return ADMIN_LABELS.home;
  if (path === ADMIN_HELP_PATH) return ADMIN_LABELS.help;
  if (path === ADMIN_VERSIONS_PATH) return ADMIN_LABELS.versions;
  return (
    ADMIN_SECTIONS.find(({ seccion }) => adminSectionPath(seccion) === path)?.label ??
    ADMIN_LABELS.notFound
  );
}
