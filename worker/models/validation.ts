import { INVALID_DATA_MESSAGE } from '@shared/validation';
import type * as z from 'zod';
import { badRequest } from './app-error';

export function parseOrThrow<Schema extends z.ZodType>(
  schema: Schema,
  value: unknown,
): z.output<Schema> {
  const result = schema.safeParse(value);

  if (!result.success) {
    throw badRequest(
      INVALID_DATA_MESSAGE,
      result.error.issues.map(({ path, message }) => ({ path: path.join('.'), message })),
    );
  }
  return result.data;
}
