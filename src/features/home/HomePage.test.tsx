import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, expect, test } from 'vitest';
import ejemplo from '@shared/content/ejemplo.json';
import { contentSchema } from '@shared/content/schema';
import { HomePage } from '@/features/home/HomePage';

const content = contentSchema.parse(ejemplo);

let container: HTMLElement;

beforeEach(async () => {
  window.history.replaceState(null, '', '/');
  ({ container } = render(<HomePage content={content} />));
  await screen.findByRole('textbox', { name: 'Mensaje' });
});

const leaveMessage = (service: string) =>
  screen.getByRole('link', { name: `Dejar un mensaje sobre ${service}` });
const message = () => screen.getByRole('textbox', { name: 'Mensaje' });

test('la portada usa una foto para escritorio y otra para el celular', () => {
  const photo = container.querySelector('#inicio img');

  expect(photo).toHaveAttribute('alt', '');
  expect(photo).toHaveAttribute('fetchpriority', 'high');
  expect(
    [...container.querySelectorAll('#inicio source')].map((source) =>
      source.getAttribute('srcset'),
    ),
  ).toEqual(['/media/hero-luz-movil.webp', '/media/hero-luz.webp']);
});

test('la foto de la portada no lleva src: Safari bajaría también la de escritorio', () => {
  expect(container.querySelector('#inicio img')).not.toHaveAttribute('src');
});

test('los botones de la portada llevan al contacto y a los servicios', () => {
  expect(screen.getByRole('link', { name: 'Consultanos' })).toHaveAttribute('href', '#contacto');
  expect(screen.getByRole('link', { name: 'Ver servicios' })).toHaveAttribute('href', '#juridicos');
});

test('la nota sobre el abono aparece solo en los servicios contables', () => {
  const tax = screen.getByRole('region', { name: content.areas.contable.titulo });

  expect(screen.getAllByText(content.areas.contable.notaAbono)).toEqual([
    within(tax).getByText(content.areas.contable.notaAbono),
  ]);
});

test('al principio no hay un área elegida ni un mensaje', () => {
  expect(screen.getByRole('radio', { name: 'Jurídica' })).not.toBeChecked();
  expect(screen.getByRole('radio', { name: 'Contable' })).not.toBeChecked();
  expect(message()).toHaveValue('');
});

test.each([
  ['Laboral', 'Jurídica'],
  ['Monotributo', 'Contable'],
])('"Dejar un mensaje" sobre %s elige el área y precarga el mensaje', (service, area) => {
  expect(leaveMessage(service)).toHaveAttribute('href', '#contacto');

  fireEvent.click(leaveMessage(service));

  expect(screen.getByRole('radio', { name: area })).toBeChecked();
  expect(message()).toHaveValue(`Consulta sobre ${service}: `);
});

test('la persona puede cambiar el área y el mensaje precargados', () => {
  fireEvent.click(leaveMessage('Laboral'));

  fireEvent.click(screen.getByRole('radio', { name: 'Contable' }));
  fireEvent.change(message(), { target: { value: 'Otra consulta' } });

  expect(screen.getByRole('radio', { name: 'Contable' })).toBeChecked();
  expect(message()).toHaveValue('Otra consulta');
});
