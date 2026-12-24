import type { Area } from '@shared/content/schema';
import * as z from 'zod';

export type ContactEmails = Record<Area, string>;

const contactEmailsSchema = z.object({ juridica: z.email(), contable: z.email() });

export function parseContactEmails(
  raw: string | undefined,
  onInvalid: () => void,
): ContactEmails | null {
  let json: unknown;
  try {
    json = JSON.parse(raw ?? '');
  } catch {
    onInvalid();
    return null;
  }

  const emails = contactEmailsSchema.safeParse(json);
  if (!emails.success) {
    onInvalid();
    return null;
  }
  return emails.data;
}
