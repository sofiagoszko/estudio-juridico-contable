import { expect, test, vi } from 'vitest';
import * as z from 'zod';
import { parseJsonConfig } from './json-config';

const schema = z.object({ nombre: z.string().trim().min(1) });

test('devuelve lo que valida el esquema, ya normalizado', () => {
  const onInvalid = vi.fn();

  expect(parseJsonConfig(schema, '{"nombre":" Laura ","otro":1}', onInvalid)).toStrictEqual({
    nombre: 'Laura',
  });
  expect(onInvalid).not.toHaveBeenCalled();
});

test.each([
  ['sin definir', undefined],
  ['vacío', ''],
  ['JSON roto', '{"nombre":'],
  ['otra forma', '{"nombre":""}'],
  ['null', 'null'],
])('%s: devuelve null y avisa una sola vez', (_case, raw) => {
  const onInvalid = vi.fn();

  expect(parseJsonConfig(schema, raw, onInvalid)).toBeNull();
  expect(onInvalid).toHaveBeenCalledOnce();
});
