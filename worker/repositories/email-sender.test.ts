import { expect, test } from 'vitest';
import { GOOGLE_TOKEN_URL } from '../config';
import { fetchThatNeverAnswers } from '../test/fetch';
import { createGmailSender } from './email-sender';

const config = {
  clientId: 'cliente',
  clientSecret: 'secreto',
  refreshToken: 'token',
  sender: { name: 'Estudio', email: 'formulario@example.com' },
};
const email = {
  area: 'contable',
  to: 'contadora@example.com',
  replyTo: { name: 'Juana', email: 'juana@example.net' },
  subject: 'Consulta web',
  text: 'Hola',
  html: '<p>Hola</p>',
} as const;

test('si Google no responde al pedir el token, corta al vencer el tiempo', async () => {
  const sender = createGmailSender(config, fetchThatNeverAnswers, 20);

  await expect(sender.send(email)).rejects.toMatchObject({ stage: 'token' });
});

test('si Gmail no responde al enviar, corta al vencer el tiempo', async () => {
  const sender = createGmailSender(
    config,
    (input, init) =>
      input === GOOGLE_TOKEN_URL
        ? Promise.resolve(Response.json({ access_token: 'acceso' }))
        : fetchThatNeverAnswers(input, init),
    20,
  );

  await expect(sender.send(email)).rejects.toMatchObject({ stage: 'send' });
});
