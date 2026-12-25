import { expect, type Page, test } from '@playwright/test';

const HERO_PHOTO = 'shared/content/media/hero-luz.jpg';

const unique = (text: string) => `${text} (${Date.now()})`;

const save = async (page: Page) => {
  await page.getByRole('main').getByRole('button', { name: 'Guardar' }).click();
  await expect(page.getByRole('main').getByText('Listo, ya está publicado.')).toBeVisible();
};

const openSection = (page: Page, name: string) =>
  page.getByRole('navigation', { name: 'Secciones del panel' }).getByRole('link', { name }).click();

const serviceCard = (page: Page, id: string) => page.locator(`#s-${id}`);

test('un servicio editado en el panel se ve en el sitio', async ({ page }) => {
  const description = unique('Despidos y liquidaciones finales');

  await page.goto('/admin');
  await openSection(page, 'Servicios jurídicos');
  await page.getByRole('link', { name: 'Editar Laboral' }).click();
  await page.getByRole('textbox', { name: 'Descripción', exact: true }).fill(description);
  await save(page);

  await page.goto('/');
  await expect(serviceCard(page, 'juridica-laboral')).toContainText(description);
});

test('la foto de la portada cambiada en el panel se ve en el sitio', async ({ page }) => {
  await page.goto('/admin/portada');
  await page.locator('input[type="file"]').setInputFiles(HERO_PHOTO);
  await page.getByRole('button', { name: 'Usar esta foto' }).click();
  await expect(page.getByText('Foto lista. Se publica cuando toques Guardar.')).toBeVisible();
  await save(page);

  await page.goto('/');
  const photo = page.locator('#inicio img');
  await expect(photo).toHaveJSProperty('complete', true);
  await expect(photo).toHaveJSProperty('naturalWidth', 1920);
  expect(await photo.evaluate((img: HTMLImageElement) => img.currentSrc)).toMatch(
    /\/media\/portada\/[0-9a-f-]{36}\.webp$/,
  );
});

test('guardar dos secciones seguidas publica los dos cambios', async ({ page }) => {
  const subtitle = unique('Asesoramiento claro y cercano');
  const note = unique('Trabajamos por abono mensual o por trámite');

  await page.goto('/admin/portada');
  await page.getByRole('textbox', { name: 'Subtítulo' }).fill(subtitle);
  await save(page);
  await openSection(page, 'Servicios contables');
  await page.getByRole('textbox', { name: 'Nota sobre el abono' }).fill(note);
  await save(page);

  await page.goto('/');
  await expect(page.locator('#inicio')).toContainText(subtitle);
  await expect(page.locator('#contables')).toContainText(note);
});

test('salir de una sección con cambios sin guardar pide confirmación', async ({ page }) => {
  const discarded = unique('Un cambio que se descarta');
  const kept = unique('Un cambio que se guarda');
  const label = page.getByRole('textbox', { name: 'Rótulo' });
  const heading = (name: string) => page.getByRole('heading', { level: 1, name });
  const dialog = page.getByRole('dialog', { name: 'Tenés cambios sin guardar' });

  await page.goto('/admin/nosotras');
  const original = await label.inputValue();

  await test.step('Seguir editando conserva lo escrito', async () => {
    await label.fill(discarded);
    await openSection(page, 'SEO');
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: 'Seguir editando' }).click();
    await expect(dialog).toBeHidden();
    await expect(heading('Sobre nosotras')).toBeVisible();
    await expect(label).toHaveValue(discarded);
  });

  await test.step('Descartar sale sin guardar', async () => {
    await openSection(page, 'SEO');
    await dialog.getByRole('button', { name: 'Descartar' }).click();
    await expect(heading('SEO')).toBeVisible();
    await openSection(page, 'Sobre nosotras');
    await expect(label).toHaveValue(original);
  });

  await test.step('Guardar publica y sale', async () => {
    await label.fill(kept);
    await openSection(page, 'SEO');
    await dialog.getByRole('button', { name: 'Guardar' }).click();
    await expect(heading('SEO')).toBeVisible();
    await page.goto('/');
    await expect(page.locator('#nosotros')).toContainText(kept);
  });
});
