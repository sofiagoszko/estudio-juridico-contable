import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import ejemplo from '@shared/content/ejemplo.json';
import { contentSchema } from '@shared/content/schema';
import { DROPDOWN_CLOSE_DELAY_MS } from '@/config';
import { DesktopNav } from '@/features/layout/DesktopNav';
import { serviceGroups } from '@/features/layout/navigation';

const { areas } = contentSchema.parse(ejemplo);

beforeEach(() => {
  vi.useFakeTimers();
  render(<DesktopNav groups={serviceGroups(areas)} />);
});

afterEach(() => vi.useRealTimers());

const legalButton = () => screen.getByRole('button', { name: 'Servicios jurídicos' });
const taxButton = () => screen.getByRole('button', { name: 'Servicios contables' });
const laborLink = () => screen.getByRole('link', { name: /^Laboral/ });
const passCloseDelay = () =>
  act(() => {
    vi.advanceTimersByTime(DROPDOWN_CLOSE_DELAY_MS);
  });

test('muestra cerrados los desplegables y enlaza las secciones', () => {
  expect(legalButton()).toHaveAttribute('aria-expanded', 'false');
  expect(screen.queryByRole('link', { name: /^Laboral/ })).not.toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Inicio' })).toHaveAttribute('href', '#inicio');
  expect(screen.getByRole('link', { name: 'Sobre nosotras' })).toHaveAttribute('href', '#nosotros');
  expect(screen.getByRole('link', { name: 'Contacto' })).toHaveAttribute('href', '#contacto');
});

test('al abrir muestra el título y el resumen de cada servicio, con el enlace a su tarjeta', () => {
  fireEvent.click(legalButton());

  expect(legalButton()).toHaveAttribute('aria-expanded', 'true');
  expect(laborLink()).toHaveAttribute('href', '#s-juridica-laboral');
  expect(laborLink()).toHaveTextContent('Despidos, liquidaciones, accidentes');
});

test('un segundo clic lo cierra', () => {
  fireEvent.click(legalButton());
  fireEvent.click(legalButton());

  expect(legalButton()).toHaveAttribute('aria-expanded', 'false');
});

test('Escape lo cierra y devuelve el foco al botón', () => {
  fireEvent.click(legalButton());
  laborLink().focus();

  fireEvent.keyDown(laborLink(), { key: 'Escape' });

  expect(legalButton()).toHaveAttribute('aria-expanded', 'false');
  expect(legalButton()).toHaveFocus();
});

test('se cierra al hacer clic afuera', () => {
  fireEvent.click(legalButton());

  fireEvent.pointerDown(document.body);

  expect(legalButton()).toHaveAttribute('aria-expanded', 'false');
});

test('se cierra cuando el foco sale hacia otro elemento', () => {
  fireEvent.click(legalButton());
  act(() => laborLink().focus());

  act(() => taxButton().focus());

  expect(legalButton()).toHaveAttribute('aria-expanded', 'false');
});

test('se cierra al elegir un servicio', () => {
  fireEvent.click(legalButton());

  fireEvent.click(laborLink());

  expect(legalButton()).toHaveAttribute('aria-expanded', 'false');
});

test('el mouse lo abre, y lo cierra al salir', () => {
  fireEvent.pointerEnter(legalButton(), { pointerType: 'mouse' });
  expect(legalButton()).toHaveAttribute('aria-expanded', 'true');

  fireEvent.pointerLeave(legalButton(), { pointerType: 'mouse' });
  expect(legalButton()).toHaveAttribute('aria-expanded', 'true');

  passCloseDelay();
  expect(legalButton()).toHaveAttribute('aria-expanded', 'false');
});

test('el clic que sigue a la apertura con el mouse no lo cierra', () => {
  fireEvent.pointerEnter(legalButton(), { pointerType: 'mouse' });
  fireEvent.click(legalButton());

  expect(legalButton()).toHaveAttribute('aria-expanded', 'true');
});

test('no se cierra al salir el mouse si el foco está en uno de sus enlaces', () => {
  fireEvent.pointerEnter(legalButton(), { pointerType: 'mouse' });
  act(() => laborLink().focus());

  fireEvent.pointerLeave(legalButton(), { pointerType: 'mouse' });
  passCloseDelay();

  expect(legalButton()).toHaveAttribute('aria-expanded', 'true');
});

test('en una pantalla táctil se abre solo con el toque', () => {
  fireEvent.pointerEnter(legalButton(), { pointerType: 'touch' });
  expect(legalButton()).toHaveAttribute('aria-expanded', 'false');

  fireEvent.click(legalButton());
  expect(legalButton()).toHaveAttribute('aria-expanded', 'true');
});

test('nunca hay dos abiertos', () => {
  fireEvent.click(legalButton());

  fireEvent.pointerEnter(taxButton(), { pointerType: 'mouse' });

  expect(legalButton()).toHaveAttribute('aria-expanded', 'false');
  expect(taxButton()).toHaveAttribute('aria-expanded', 'true');
});
