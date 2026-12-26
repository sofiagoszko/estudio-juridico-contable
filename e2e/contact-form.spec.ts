import { expect, test } from '@playwright/test';
import { CONTACT_API_PATH, CONTACT_MESSAGES } from '@shared/contact';

test('el formulario marca los errores, se corrige y se envía una sola vez', async ({ page }) => {
  const form = page.locator('#contacto form');
  const name = form.getByRole('textbox', { name: 'Nombre y apellido' });
  const email = form.getByRole('textbox', { name: 'Email' });
  const area = form.getByRole('radiogroup', { name: 'Área de consulta' });
  const message = form.getByRole('textbox', { name: 'Mensaje' });
  const privacy = form.getByRole('checkbox', { name: /política de privacidad/ });
  const legalNotice = form.getByRole('checkbox', { name: /aviso legal/ });

  const fields = [
    { field: name, error: CONTACT_MESSAGES.nombre },
    { field: email, error: CONTACT_MESSAGES.email },
    { field: area, error: CONTACT_MESSAGES.area },
    { field: message, error: CONTACT_MESSAGES.mensajeCorto },
    { field: privacy, error: CONTACT_MESSAGES.consentimiento },
    { field: legalNotice, error: CONTACT_MESSAGES.avisoLegal },
  ];

  const { promise: released, resolve: release } = Promise.withResolvers<void>();
  let requests = 0;
  await page.route(`**${CONTACT_API_PATH}`, async (route) => {
    requests += 1;
    await released;
    await route.continue();
  });

  await page.goto('/#contacto');

  await test.step('enviar vacío muestra el error de cada campo', async () => {
    await form.getByRole('button', { name: 'Enviar consulta' }).click();
    for (const { field, error } of fields) {
      await expect(field).toHaveAccessibleDescription(error);
      await expect(form.getByText(error)).toBeVisible();
    }
    await expect(name).toBeFocused();
  });

  await test.step('al corregir, los errores desaparecen', async () => {
    await name.fill('Juana Pérez');
    await email.fill('juana@example.com');
    await area.getByRole('radio', { name: 'Contable' }).check();
    await message.fill('Quiero consultar por el alta de un monotributo.');
    await privacy.check();
    await legalNotice.check();
    for (const { error } of fields) {
      await expect(form.getByText(error)).toBeHidden();
    }
  });

  await test.step('mientras envía, el botón queda deshabilitado', async () => {
    await expect(form.locator('input[name="cf-turnstile-response"]')).toHaveValue(/.+/, {
      timeout: 20_000,
    });
    await form.getByRole('button', { name: 'Enviar consulta' }).click();
    await expect(form.getByRole('button', { name: 'Enviando…' })).toBeDisabled();
    release();
  });

  await test.step('se ve la confirmación', async () => {
    const contact = page.locator('#contacto');
    await expect(contact.getByRole('heading', { name: 'Recibimos tu consulta' })).toBeFocused();
    await expect(contact).toContainText(
      'Gracias, Juana. Te vamos a responder a juana@example.com.',
    );
    await expect(form).toBeHidden();
    expect(requests).toBe(1);
  });
});
