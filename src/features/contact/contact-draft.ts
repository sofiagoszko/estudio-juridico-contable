import type { Area, Servicio } from '@shared/content/schema';

export interface ContactDraft {
  area: Area | null;
  message: string;
  prefill: string;
}

export const EMPTY_DRAFT: ContactDraft = { area: null, message: '', prefill: '' };

export function draftForService(
  { message, prefill }: ContactDraft,
  area: Area,
  { titulo }: Pick<Servicio, 'titulo'>,
): ContactDraft {
  const nextPrefill = `Consulta sobre ${titulo}: `;
  const written = withoutUntouchedPrefill(message, prefill).trimEnd();

  if (!written) return { area, message: nextPrefill, prefill: nextPrefill };
  if (written.includes(nextPrefill)) return { area, message: written, prefill: '' };

  return { area, message: `${written}\n\n${nextPrefill}`, prefill: nextPrefill };
}

function withoutUntouchedPrefill(message: string, prefill: string): string {
  return message.endsWith(prefill) ? message.slice(0, message.length - prefill.length) : message;
}
