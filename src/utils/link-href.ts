import { ENLACE_PERMITIDO } from '@shared/content/rich-text';

const EMAIL = /^[^\s@:/]+@[^\s@/]+\.[^\s@/]+$/;
const SIN_PROTOCOLO = /^www\./i;

export function linkHref(input: string): string | null {
  const value = input.trim();
  if (EMAIL.test(value)) return `mailto:${value}`;

  const href = SIN_PROTOCOLO.test(value) ? `https://${value}` : value;
  return ENLACE_PERMITIDO.test(href) ? href : null;
}
