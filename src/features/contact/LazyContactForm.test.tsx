import { act, type ComponentType, createRef } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import ejemplo from '@shared/content/ejemplo.json';
import { contentSchema } from '@shared/content/schema';
import {
  ContactForm,
  type ContactFormHandle,
  type ContactFormProps,
} from '@/features/contact/ContactForm';
import { LazyContactForm } from '@/features/contact/LazyContactForm';

const professionals = contentSchema.parse(ejemplo).profesionales;

function setup() {
  let resolve: (form: ComponentType<ContactFormProps>) => void = () => undefined;
  let reject: (error: Error) => void = () => undefined;
  const promise = new Promise<ComponentType<ContactFormProps>>((onResolve, onReject) => {
    resolve = onResolve;
    reject = onReject;
  });
  const ref = createRef<ContactFormHandle>();
  const onReload = vi.fn();
  const load = () => promise;

  render(
    <LazyContactForm ref={ref} professionals={professionals} load={load} onReload={onReload} />,
  );
  return {
    onReload,
    leaveMessage: (titulo: string) => act(() => ref.current?.applyService('juridica', { titulo })),
    arrive: () =>
      act(async () => {
        resolve(ContactForm);
        await promise;
      }),
    fail: () =>
      act(async () => {
        reject(new TypeError('Failed to fetch'));
        await promise.catch(() => undefined);
      }),
  };
}

const message = () => screen.getByRole('textbox', { name: 'Mensaje' });

test('mientras llega el formulario, muestra un esqueleto', async () => {
  const { arrive } = setup();

  expect(screen.getByRole('status')).toHaveTextContent('Cargando…');
  expect(screen.queryByRole('textbox')).not.toBeInTheDocument();

  await arrive();

  expect(message()).toHaveValue('');
  expect(screen.queryByText('Cargando…')).not.toBeInTheDocument();
});

test('"Dejar un mensaje" antes de que llegue el formulario no se pierde', async () => {
  const { leaveMessage, arrive } = setup();

  leaveMessage('Laboral');
  await arrive();

  expect(screen.getByRole('radio', { name: 'Jurídica' })).toBeChecked();
  expect(message()).toHaveValue('Consulta sobre Laboral: ');
});

test('el pedido en espera se aplica una sola vez: no pisa lo que la persona escribe después', async () => {
  const { leaveMessage, arrive } = setup();
  leaveMessage('Laboral');
  await arrive();

  fireEvent.change(message(), { target: { value: 'Otra consulta' } });
  fireEvent.click(screen.getByRole('radio', { name: 'Contable' }));

  expect(message()).toHaveValue('Otra consulta');
  expect(screen.getByRole('radio', { name: 'Contable' })).toBeChecked();
});

test('si el formulario no carga, lo avisa y ofrece recargar', async () => {
  const { fail, onReload } = setup();

  await fail();

  expect(screen.getByRole('alert')).toHaveTextContent('No pudimos cargar el formulario');
  fireEvent.click(screen.getByRole('button', { name: 'Recargar' }));
  expect(onReload).toHaveBeenCalledOnce();
});
