import * as z from 'zod';

const adminNamesSchema = z.record(z.string(), z.string().trim().min(1).max(80));

export type NameFor = (email: string) => string | null;

export function createAdminNames(raw: string | undefined, onInvalid: () => void): NameFor {
  const names = parseNames(raw, onInvalid);
  return (email) => names.get(email.toLowerCase()) ?? null;
}

function parseNames(raw: string | undefined, onInvalid: () => void): Map<string, string> {
  if (!raw) {
    return new Map();
  }

  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    onInvalid();
    return new Map();
  }

  const names = adminNamesSchema.safeParse(json);
  if (!names.success) {
    onInvalid();
    return new Map();
  }
  return new Map(Object.entries(names.data).map(([email, name]) => [email.toLowerCase(), name]));
}
