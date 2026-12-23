import { expect, test, vi } from 'vitest';
import { parseContactEmails } from './contact-emails';

test('devuelve el mail de cada área', () => {
  const onInvalid = vi.fn();

  expect(
    parseContactEmails('{"juridica":"a@example.com","contable":"b@example.com"}', onInvalid),
  ).toStrictEqual({ juridica: 'a@example.com', contable: 'b@example.com' });
  expect(onInvalid).not.toHaveBeenCalled();
});

test.each([
  ['vacío', ''],
  ['sin definir', undefined],
  ['JSON roto', '{"juridica":'],
  ['un área sin mail', '{"juridica":"a@example.com"}'],
  ['un mail inválido', '{"juridica":"a@example.com","contable":"no-es-mail"}'],
  ['una lista', '["a@example.com","b@example.com"]'],
])('%s: devuelve null y avisa', (_case, raw) => {
  const onInvalid = vi.fn();

  expect(parseContactEmails(raw, onInvalid)).toBeNull();
  expect(onInvalid).toHaveBeenCalledOnce();
});
