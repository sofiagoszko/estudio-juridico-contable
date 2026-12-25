import type { Contact } from '@shared/contact';
import type { Area } from '@shared/content/schema';
import { type Acceptance, acceptanceText } from './acceptance';
import { escapeHtml } from './html';

export interface Mailbox {
  email: string;
  name: string;
}

export interface ContactEmail {
  area: Area;
  to: string;
  replyTo: Mailbox;
  subject: string;
  text: string;
  html: string;
}

const AREA_NAMES: Record<Area, string> = { juridica: 'jurídica', contable: 'contable' };

export function buildContactEmail(
  contact: Contact,
  to: string,
  acceptance: Acceptance,
): ContactEmail {
  const { nombre, email, telefono, area, mensaje } = contact;
  const areaName = AREA_NAMES[area];
  const accepted = acceptanceText(acceptance);
  const phone = telefono || 'No lo dejó';

  const text = [
    'Nueva consulta desde el sitio web.',
    '',
    `Nombre: ${nombre}`,
    `Email: ${email}`,
    `Teléfono: ${phone}`,
    `Área: ${areaName}`,
    '',
    'Mensaje:',
    mensaje,
    '',
    `Para contestar, tocá "Responder": la respuesta le llega a ${email}.`,
    '',
    `Constancia: ${accepted}`,
  ].join('\n');

  const html = [
    '<p>Nueva consulta desde el sitio web.</p>',
    '<p>',
    `<strong>Nombre:</strong> ${escapeHtml(nombre)}<br>`,
    `<strong>Email:</strong> ${escapeHtml(email)}<br>`,
    `<strong>Teléfono:</strong> ${escapeHtml(phone)}<br>`,
    `<strong>Área:</strong> ${areaName}`,
    '</p>',
    '<p><strong>Mensaje:</strong></p>',
    `<p>${escapeHtml(mensaje).replace(/\r?\n/g, '<br>')}</p>`,
    `<p>Para contestar, tocá "Responder": la respuesta le llega a ${escapeHtml(email)}.</p>`,
    `<p><strong>Constancia:</strong> ${accepted}</p>`,
  ].join('\n');

  return {
    area,
    to,
    replyTo: { email, name: nombre },
    subject: `Consulta web – Área ${areaName}`,
    text,
    html,
  };
}
