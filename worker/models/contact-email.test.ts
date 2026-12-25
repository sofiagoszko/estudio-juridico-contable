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

const email = buildContactEmail(contact, 'abogada@example.com');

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

test('el token de Turnstile y el consentimiento no van en el mail', () => {
  expect(`${email.text}${email.html}`).not.toContain('token');
});
