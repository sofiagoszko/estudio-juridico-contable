import type { Mailbox } from './contact-email';

export interface MimeMessage {
  from: Mailbox;
  to: string;
  replyTo: Mailbox;
  subject: string;
  text: string;
  html: string;
}

const LINE_BREAK = /[\r\n]/;
const BASE64_LINE = 76;

export class HeaderInjectionError extends Error {
  override readonly name = 'HeaderInjectionError';
}

export function buildMime(message: MimeMessage, boundary = crypto.randomUUID()): string {
  const { from, to, replyTo, subject, text, html } = message;
  assertSingleLine([from.email, from.name, to, replyTo.email, replyTo.name, subject]);

  return [
    `From: ${mailbox(from)}`,
    `To: <${to}>`,
    `Reply-To: ${mailbox(replyTo)}`,
    `Subject: ${encodedWord(subject)}`,
    'MIME-Version: 1.0',
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
    '',
    part(boundary, 'text/plain', text),
    part(boundary, 'text/html', html),
    `--${boundary}--`,
    '',
  ].join('\r\n');
}

export function toBase64Url(value: string): string {
  return utf8Base64(value).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function assertSingleLine(values: string[]) {
  if (values.some((value) => LINE_BREAK.test(value))) {
    throw new HeaderInjectionError('Un encabezado del mail tiene un salto de línea.');
  }
}

// Codificar siempre el nombre evita escapar comillas y admite tildes.
const mailbox = ({ email, name }: Mailbox) => `${encodedWord(name)} <${email}>`;

const encodedWord = (value: string) => `=?UTF-8?B?${utf8Base64(value)}?=`;

function part(boundary: string, type: string, body: string): string {
  return [
    `--${boundary}`,
    `Content-Type: ${type}; charset=UTF-8`,
    'Content-Transfer-Encoding: base64',
    '',
    wrap(utf8Base64(body)),
  ].join('\r\n');
}

function wrap(base64: string): string {
  return base64.match(new RegExp(`.{1,${BASE64_LINE}}`, 'g'))?.join('\r\n') ?? '';
}

function utf8Base64(value: string): string {
  let binary = '';
  for (const byte of new TextEncoder().encode(value)) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary);
}
