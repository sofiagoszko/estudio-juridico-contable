import { expect, test } from 'vitest';
import { buildMime, HeaderInjectionError, type MimeMessage, toBase64Url } from './mime';

const message: MimeMessage = {
  from: { email: 'formulario@example.com', name: 'Estudio Integral' },
  to: 'abogada@example.com',
  replyTo: { email: 'juana@example.net', name: 'Juana "La" Pérez' },
  subject: 'Consulta web – Área jurídica',
  text: 'Hola, ¿cómo están?',
  html: '<p>Hola</p>',
};

const word = (value: string) =>
  `=?UTF-8?B?${btoa(String.fromCharCode(...new TextEncoder().encode(value)))}?=`;

test('codifica los nombres y el asunto con tildes y comillas', () => {
  const mime = buildMime(message, 'separador');

  expect(mime).toContain(`From: ${word('Estudio Integral')} <formulario@example.com>`);
  expect(mime).toContain(`Reply-To: ${word('Juana "La" Pérez')} <juana@example.net>`);
  expect(mime).toContain(`Subject: ${word('Consulta web – Área jurídica')}`);
  expect(mime).toContain('To: <abogada@example.com>');
});

test('manda texto y HTML como alternativas, en UTF-8 y base64', () => {
  const mime = buildMime(message, 'separador');

  expect(mime).toContain('Content-Type: multipart/alternative; boundary="separador"');
  expect(mime).toContain('Content-Type: text/plain; charset=UTF-8');
  expect(mime).toContain('Content-Type: text/html; charset=UTF-8');
  expect(mime).not.toContain('¿cómo');
  expect(mime.endsWith('--separador--\r\n')).toBe(true);
});

test('corta el base64 del cuerpo en líneas de 76 caracteres', () => {
  const mime = buildMime({ ...message, text: 'a'.repeat(500) }, 'separador');
  const base64Lines = mime.split('\r\n').filter((line) => /^[A-Za-z0-9+/=]{20,}$/.test(line));

  expect(base64Lines.length).toBeGreaterThan(1);
  for (const line of base64Lines) {
    expect(line.length).toBeLessThanOrEqual(76);
  }
});

test.each([
  ['el nombre', { replyTo: { email: 'juana@example.net', name: 'Juana\r\nBcc: x@example.com' } }],
  ['el asunto', { subject: 'Hola\nBcc: x@example.com' }],
  ['el destinatario', { to: 'a@example.com\r\nBcc: x@example.com' }],
])('rechaza un salto de línea en %s', (_field, override) => {
  expect(() => buildMime({ ...message, ...override })).toThrow(HeaderInjectionError);
});

test('toBase64Url no deja caracteres que cambian en una URL', () => {
  const encoded = toBase64Url('¿>?~ñ'.repeat(10));

  expect(encoded).toMatch(/^[A-Za-z0-9_-]+$/);
});
