import { expect, test } from '@playwright/test';

test('el menú del celular lleva a la tarjeta del servicio elegido', async ({ page }) => {
  const header = page.getByRole('banner');
  const menu = page.getByRole('navigation', { name: 'Principal' });
  const card = page.locator('#s-juridica-siniestros');

  await page.goto('/');
  await header.getByRole('button', { name: 'Menú' }).click();
  await menu.getByRole('button', { name: 'Servicios jurídicos' }).click();
  await menu.getByRole('link', { name: 'Siniestros' }).click();

  await expect(menu).toBeHidden();
  await expect(card).toBeInViewport();

  const headerBottom = await header.evaluate((element) => element.getBoundingClientRect().bottom);
  await expect
    .poll(() => card.evaluate((element) => element.getBoundingClientRect().top))
    .toBeGreaterThanOrEqual(headerBottom);
});
