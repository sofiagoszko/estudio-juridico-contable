import * as z from 'zod';
import { parseJsonConfig } from './json-config';

const adminNamesSchema = z.record(z.string(), z.string().trim().min(1).max(80));

export type NameFor = (email: string) => string | null;

export function createAdminNames(raw: string | undefined, onInvalid: () => void): NameFor {
  const names = parseNames(raw, onInvalid);
  return (email) => names.get(email.toLowerCase()) ?? null;
}

function parseNames(raw: string | undefined, onInvalid: () => void): Map<string, string> {
  const names = raw ? parseJsonConfig(adminNamesSchema, raw, onInvalid) : null;
  return new Map(Object.entries(names ?? {}).map(([email, name]) => [email.toLowerCase(), name]));
}
