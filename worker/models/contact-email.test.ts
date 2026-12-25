import type { Contact } from '@shared/contact';
import { expect, test } from 'vitest';
import { buildContactEmail } from './contact-email';

const contact: Contact = {
  nombre: 'Juana <b>Pérez</b>',
  email: 'juana@example.net',
  telefono: '',
  area: 'juridica',
  mensaje: 'Primera línea\nSegunda & <última>',
  consentimiento: true,
  avisoLegal: true,
  turnstileToken: 'token',
};

const email = buildContactEmail(contact, 'abogada@example.com', {
  acceptedAt: new Date('2027-02-15T17:32:00.000Z'),
  versions: { privacidad: '2027-01-10T12:15:00.000Z', avisoLegal: '2027-01-10T12:20:00.000Z' },
});

test('va al destino del área, con Reply-To al visitante y el asunto del área', () => {
  expect(email).toMatchObject({
    area: 'juridica',
    to: 'abogada@example.com',
    replyTo: { email: 'juana@example.net', name: 'Juana <b>Pérez</b>' },
    subject: 'Consulta web – Área jurídica',
  });
});

test('el texto plano lleva los datos tal como llegaron', () => {
  expect(email.text).toContain('Nombre: Juana <b>Pérez</b>');
  expect(email.text).toContain('Teléfono: No lo dejó');
  expect(email.text).toContain('Primera línea\nSegunda & <última>');
});

test('el HTML escapa todo lo que escribió el visitante y respeta los saltos de línea', () => {
  expect(email.html).toContain('Juana &lt;b&gt;Pérez&lt;/b&gt;');
  expect(email.html).toContain('Primera línea<br>Segunda &amp; &lt;última&gt;');
  expect(email.html).not.toContain('<b>');
});

test('las dos versiones del mail llevan la constancia de lo que aceptó', () => {
  expect(email.text).toContain('Constancia: El 15/02/2027 a las 14:32');
  expect(email.html).toContain('<strong>Constancia:</strong> El 15/02/2027 a las 14:32');
});

test('el token de Turnstile no va en el mail', () => {
  expect(`${email.text}${email.html}`).not.toContain('token');
});
