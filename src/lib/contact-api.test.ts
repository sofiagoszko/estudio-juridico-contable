import { CONTACT_MESSAGES, type Contact } from '@shared/contact';
import { afterEach, expect, test, vi } from 'vitest';
import { sendContact } from '@/lib/contact-api';

const CONTACT: Contact = {
  nombre: 'Juan Pérez',
  email: 'juan@correo.com',
  telefono: '',
  area: 'juridica',
  mensaje: 'Necesito asesoramiento laboral.',
  consentimiento: true,
  avisoLegal: true,
  turnstileToken: 'token',
};

afterEach(() => {
  vi.restoreAllMocks();
});

test('si se corta la conexión, avisa que no se sabe si la consulta llegó', async () => {
  vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'));

  await expect(sendContact(CONTACT)).rejects.toMatchObject({
    kind: 'network',
    message: CONTACT_MESSAGES.envioSinConfirmar,
  });
});

test('si el Worker responde un error, usa su mensaje', async () => {
  vi.spyOn(globalThis, 'fetch').mockResolvedValue(
    Response.json(
      { error: { code: 'bad_gateway', message: CONTACT_MESSAGES.envioFallido } },
      { status: 502 },
    ),
  );

  await expect(sendContact(CONTACT)).rejects.toMatchObject({
    kind: 'server',
    message: CONTACT_MESSAGES.envioFallido,
  });
});
