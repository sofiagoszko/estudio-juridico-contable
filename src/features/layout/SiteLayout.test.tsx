import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import ejemplo from '@shared/content/ejemplo.json';
import { contentSchema } from '@shared/content/schema';
import { HEADER_SOLID_AFTER_PX } from '@/config';
import { SiteLayout } from '@/features/layout/SiteLayout';

const content = contentSchema.parse(ejemplo);

beforeEach(() => {
  render(<SiteLayout content={content}>Contenido de la página</SiteLayout>);
});

afterEach(() => vi.unstubAllGlobals());

const menuButton = () => screen.getByRole('button', { name: /^(Menú|Cerrar)$/ });
const panel = () => {
  const element = document.getElementById('menu-movil');
  if (!element) throw new Error('Falta el panel del menú móvil');
  return element;
};
const openMenu = () => {
  menuButton().focus();
  fireEvent.click(menuButton());
};

function scrollTo(y: number) {
  vi.stubGlobal('scrollY', y);
  fireEvent.scroll(window);
}

test('"Saltar al contenido" es el primer enlace y apunta al contenido', () => {
  const [first] = screen.getAllByRole('link');

  expect(first).toHaveTextContent('Saltar al contenido');
  expect(first).toHaveAttribute('href', '#contenido');
  expect(screen.getByRole('main')).toHaveAttribute('id', 'contenido');
});

test('el encabezado pasa de transparente a azul al hacer scroll', () => {
  const header = screen.getByRole('banner');
  expect(header).toHaveClass('bg-transparent');

  scrollTo(HEADER_SOLID_AFTER_PX + 1);
  expect(header).toHaveClass('bg-night-900');

  scrollTo(0);
  expect(header).toHaveClass('bg-transparent');
});

test('el botón abre y cierra el menú móvil', () => {
  expect(panel()).not.toBeVisible();

  openMenu();
  expect(panel()).toBeVisible();
  expect(menuButton()).toHaveTextContent('Cerrar');
  expect(menuButton()).toHaveAttribute('aria-expanded', 'true');
  expect(menuButton()).toHaveAttribute('aria-controls', 'menu-movil');

  fireEvent.click(menuButton());
  expect(panel()).not.toBeVisible();
  expect(menuButton()).toHaveTextContent('Menú');
  expect(menuButton()).toHaveAttribute('aria-expanded', 'false');
});

test('con el menú abierto, el fondo no se desplaza ni recibe foco', () => {
  const main = screen.getByRole('main');
  const footer = screen.getByRole('contentinfo');

  openMenu();
  expect(document.documentElement).toHaveStyle({ overflow: 'hidden' });
  expect(main).toHaveAttribute('inert');
  expect(footer).toHaveAttribute('inert');

  fireEvent.click(menuButton());
  expect(document.documentElement).not.toHaveStyle({ overflow: 'hidden' });
  expect(main).not.toHaveAttribute('inert');
  expect(footer).not.toHaveAttribute('inert');
});

test('Escape cierra el menú y devuelve el foco al botón', () => {
  openMenu();
  within(panel()).getByRole('link', { name: 'Inicio' }).focus();

  fireEvent.keyDown(document.body, { key: 'Escape' });

  expect(panel()).not.toBeVisible();
  expect(menuButton()).toHaveFocus();
});

test('tocar un servicio cierra el menú y no devuelve el foco al botón', () => {
  openMenu();
  fireEvent.click(within(panel()).getByRole('button', { name: 'Servicios jurídicos' }));
  const service = within(panel()).getByRole('link', { name: 'Laboral' });
  expect(service).toHaveAttribute('href', '#s-juridica-laboral');
  service.focus();

  fireEvent.click(service);

  expect(panel()).not.toBeVisible();
  expect(menuButton()).not.toHaveFocus();
});

test('"Consultanos" lleva al formulario y cierra el menú', () => {
  openMenu();
  const link = within(panel()).getByRole('link', { name: 'Consultanos' });
  expect(link).toHaveAttribute('href', '#contacto');

  fireEvent.click(link);

  expect(panel()).not.toBeVisible();
});

test('Tab circula entre el botón y el último enlace del panel', () => {
  openMenu();
  const last = within(panel()).getByRole('link', { name: /área contable/ });

  fireEvent.keyDown(menuButton(), { key: 'Tab', shiftKey: true });
  expect(last).toHaveFocus();

  fireEvent.keyDown(last, { key: 'Tab' });
  expect(menuButton()).toHaveFocus();
});

test('si el foco quedó afuera, Tab lo trae de vuelta al menú', () => {
  openMenu();
  act(() => menuButton().blur());

  fireEvent.keyDown(document.body, { key: 'Tab' });

  expect(menuButton()).toHaveFocus();
});

test.each([
  ['legal', '5492215550101', 'Hola Laura, quiero hacer una consulta.'],
  ['contable', '5492215550102', 'Hola Carolina, quiero hacer una consulta.'],
])('el WhatsApp del área %s abre el chat correcto con su mensaje', (area, number, message) => {
  openMenu();
  const link = within(panel()).getByRole<HTMLAnchorElement>('link', {
    name: `Comunicate con el área ${area} por WhatsApp`,
  });
  const url = new URL(link.href);

  expect(link).toHaveTextContent(`Comunicate con el área ${area}`);
  expect(url.origin + url.pathname).toBe(`https://wa.me/${number}`);
  expect(url.searchParams.get('text')).toBe(message);
});

test('el menú no muestra ningún número de teléfono', () => {
  openMenu();

  expect(panel()).not.toHaveTextContent(/\d/);
});
