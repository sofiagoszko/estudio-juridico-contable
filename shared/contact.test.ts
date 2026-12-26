import { describe, expect, test } from 'vitest';
import * as z from 'zod';
import { CONTACT_LIMITS, CONTACT_MESSAGES, contactSchema } from './contact';

const valid = {
  nombre: 'Juan Pérez',
  email: 'juanperez@example.com',
  telefono: '221 555 0101',
  area: 'juridica',
  mensaje: 'Quería consultar por una sucesión.',
  consentimiento: true,
  avisoLegal: true,
  turnstileToken: 'token',
};

function messagesFor(values: Record<string, unknown>) {
  const result = contactSchema.safeParse(values);
  return result.success ? {} : z.flattenError(result.error).fieldErrors;
}

test('acepta una consulta completa y recorta los espacios', () => {
  const parsed = contactSchema.parse({ ...valid, nombre: '  Juan Pérez  ' });

  expect(parsed.nombre).toBe('Juan Pérez');
});

test('el teléfono es opcional y puede ir vacío', () => {
  expect(contactSchema.safeParse({ ...valid, telefono: undefined }).success).toBe(true);
  expect(contactSchema.safeParse({ ...valid, telefono: '' }).success).toBe(true);
});

test.each(['+54 9 221 555-0101', '(221) 555-0101', '2215550101'])(
  'acepta el teléfono %s',
  (telefono) => {
    expect(contactSchema.safeParse({ ...valid, telefono }).success).toBe(true);
  },
);

describe('cada campo tiene su mensaje', () => {
  test.each([
    ['nombre', { nombre: '   ' }, CONTACT_MESSAGES.nombre],
    ['nombre', { nombre: 'a'.repeat(CONTACT_LIMITS.nombre + 1) }, CONTACT_MESSAGES.nombreLargo],
    ['nombre', { nombre: 'Juan\r\nBcc: otro@example.com' }, CONTACT_MESSAGES.nombre],
    ['email', { email: 'juanperez@' }, CONTACT_MESSAGES.email],
    ['telefono', { telefono: '221-abc' }, CONTACT_MESSAGES.telefono],
    ['telefono', { telefono: '1234' }, CONTACT_MESSAGES.telefono],
    ['area', { area: '' }, CONTACT_MESSAGES.area],
    ['mensaje', { mensaje: 'Hola' }, CONTACT_MESSAGES.mensajeCorto],
    ['mensaje', { mensaje: 'a'.repeat(CONTACT_LIMITS.mensaje + 1) }, CONTACT_MESSAGES.mensajeLargo],
    ['consentimiento', { consentimiento: false }, CONTACT_MESSAGES.consentimiento],
    ['avisoLegal', { avisoLegal: false }, CONTACT_MESSAGES.avisoLegal],
    ['turnstileToken', { turnstileToken: '' }, CONTACT_MESSAGES.turnstile],
  ])('%s: %o', (field, override, message) => {
    expect(messagesFor({ ...valid, ...override })).toStrictEqual({ [field]: [message] });
  });
});
