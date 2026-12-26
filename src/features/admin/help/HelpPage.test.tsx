import { screen, within } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { defaultHandlers, mockApi, renderPanel } from '@/features/admin/test-helpers';

afterEach(() => {
  vi.restoreAllMocks();
});

test('muestra la guía de docs/producto.md y al final el contacto de soporte', async () => {
  mockApi(defaultHandlers());
  renderPanel('/admin/ayuda');
  const main = within(screen.getByRole('main'));

  expect(main.getByRole('heading', { level: 1, name: 'Ayuda' })).toBeInTheDocument();
  expect(main.getByRole('heading', { level: 2, name: 'Guía del panel' })).toBeInTheDocument();
  expect(main.getByRole('heading', { name: 'Cómo entrar' })).toBeInTheDocument();

  const whatsapp = await main.findByRole('link', { name: /Escribir por WhatsApp/ });
  expect(whatsapp).toHaveAttribute(
    'href',
    `https://wa.me/5492215550000?text=${encodeURIComponent('Hola, necesito ayuda con el panel del sitio.')}`,
  );
  expect(whatsapp).toHaveAttribute('target', '_blank');
  expect(main.getByRole('link', { name: 'soporte@example.com' })).toHaveAttribute(
    'href',
    'mailto:soporte@example.com',
  );
});

test('si no hay contacto de soporte cargado, lo dice en lugar de mostrar botones rotos', async () => {
  mockApi({ ...defaultHandlers(), '/api/admin/soporte': () => Response.json({ soporte: null }) });
  renderPanel('/admin/ayuda');

  expect(
    await screen.findByText('Por ahora no hay un contacto de soporte cargado.'),
  ).toBeInTheDocument();
  expect(screen.queryByRole('link', { name: /WhatsApp/ })).not.toBeInTheDocument();
});

test('"Ayuda" del encabezado lleva a la guía', async () => {
  mockApi(defaultHandlers());
  renderPanel();

  within(screen.getByRole('banner')).getByRole('link', { name: 'Ayuda' }).click();

  expect(await screen.findByRole('heading', { level: 1, name: 'Ayuda' })).toBeInTheDocument();
});
