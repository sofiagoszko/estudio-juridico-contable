import type * as z from 'zod';

export const maxOf = (schema: z.ZodString) => schema.maxLength ?? Infinity;

export const counter = (value: string | undefined, max: number) =>
  Number.isFinite(max) ? { length: [...(value ?? '')].length, max } : undefined;
