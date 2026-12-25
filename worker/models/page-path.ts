import { ADMIN_PATH, INDEXABLE_PATHS } from '../config';

export const isAdminPath = (path: string) =>
  path === ADMIN_PATH || path.startsWith(`${ADMIN_PATH}/`);

export function indexablePath(path: string): string | undefined {
  const normalized = path.length > 1 ? path.replace(/\/$/, '') : path;
  return INDEXABLE_PATHS.find((indexable) => indexable === normalized);
}
