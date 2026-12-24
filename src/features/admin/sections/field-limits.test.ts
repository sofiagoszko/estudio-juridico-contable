import { expect, test } from 'vitest';
import * as z from 'zod';
import { counter, maxOf } from '@/features/admin/sections/field-limits';

test.each(['Título', '⚖️ Estudio 😀', '👨‍👩‍👧'])(
  'el contador de "%s" coincide con lo que acepta Zod',
  (text) => {
    const length = counter(text, 100)?.length ?? 0;

    expect(z.string().max(length).safeParse(text).success).toBe(true);
    expect(
      z
        .string()
        .max(length - 1)
        .safeParse(text).success,
    ).toBe(false);
  },
);

test('sin límite en el esquema no hay contador', () => {
  expect(counter('Texto', maxOf(z.string()))).toBeUndefined();
});
