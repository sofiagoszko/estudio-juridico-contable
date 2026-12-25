import type { Area } from '@shared/content/schema';
import * as z from 'zod';
import { parseJsonConfig } from './json-config';

export type ContactEmails = Record<Area, string>;

const contactEmailsSchema = z.object({ juridica: z.email(), contable: z.email() });

export const parseContactEmails = (
  raw: string | undefined,
  onInvalid: () => void,
): ContactEmails | null => parseJsonConfig(contactEmailsSchema, raw, onInvalid);
