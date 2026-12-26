import type { Area } from '@shared/content/schema';

const MAX_ID_LENGTH = 60;

export function serviceId(area: Area, titulo: string, otherIds: readonly string[]): string {
  const base = `${area}-${slugify(titulo) || 'servicio'}`
    .slice(0, MAX_ID_LENGTH)
    .replace(/-+$/, '');

  if (!otherIds.includes(base)) return base;

  for (let suffix = 2; ; suffix++) {
    const ending = `-${suffix}`;
    const candidate = `${base.slice(0, MAX_ID_LENGTH - ending.length).replace(/-+$/, '')}${ending}`;
    if (!otherIds.includes(candidate)) return candidate;
  }
}

function slugify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}
