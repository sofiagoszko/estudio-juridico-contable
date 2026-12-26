import type * as z from 'zod';

export function parseJsonConfig<Schema extends z.ZodType>(
  schema: Schema,
  raw: string | undefined,
  onInvalid: () => void,
): z.output<Schema> | null {
  const config = schema.safeParse(jsonOrUndefined(raw));
  if (!config.success) {
    onInvalid();
    return null;
  }
  return config.data;
}

function jsonOrUndefined(raw = ''): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    return undefined;
  }
}
