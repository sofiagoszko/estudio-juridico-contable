import { expect, test, vi } from 'vitest';
import { createAdminNames } from './admin-names';

const NAMES = JSON.stringify({ 'Laura@Example.com': 'Laura', 'carolina@example.com': 'Carolina' });

test('devuelve el nombre de cada mail, sin distinguir mayúsculas', () => {
  const onInvalid = vi.fn();
  const nameFor = createAdminNames(NAMES, onInvalid);

  expect(nameFor('laura@example.com')).toBe('Laura');
  expect(nameFor('CAROLINA@example.com')).toBe('Carolina');
  expect(onInvalid).not.toHaveBeenCalled();
});

test('un mail que no está da null', () => {
  expect(createAdminNames(NAMES, vi.fn())('otra@example.com')).toBeNull();
});

test.each([undefined, ''])('sin el secreto (%j) da null y no es un error', (raw) => {
  const onInvalid = vi.fn();

  expect(createAdminNames(raw, onInvalid)('laura@example.com')).toBeNull();
  expect(onInvalid).not.toHaveBeenCalled();
});

test.each([
  ['un JSON mal formado', '{"laura@example.com": "Laura"'],
  ['una lista', '["Laura"]'],
  ['un nombre que no es texto', '{"laura@example.com": 1}'],
  ['un nombre vacío', '{"laura@example.com": "  "}'],
])('con %s, todos los nombres son null y avisa una vez', (_case, raw) => {
  const onInvalid = vi.fn();
  const nameFor = createAdminNames(raw, onInvalid);

  expect(nameFor('laura@example.com')).toBeNull();
  expect(nameFor('carolina@example.com')).toBeNull();
  expect(onInvalid).toHaveBeenCalledTimes(1);
});
