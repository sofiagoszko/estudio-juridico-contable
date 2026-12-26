import { act, createRef, type Ref } from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { CONTACT_MESSAGES } from '@shared/contact';
import ejemplo from '@shared/content/ejemplo.json';
import { contentSchema } from '@shared/content/schema';
import { whatsappDeProfesional } from '@shared/whatsapp';
import { ContactForm, type ContactFormHandle } from '@/features/contact/ContactForm';
import { ApiError } from '@/lib/api';
import type { SendContact } from '@/lib/contact-api';
import type { TurnstileApi, TurnstileRenderOptions } from '@/lib/turnstile';

const professionals = contentSchema.parse(ejemplo).profesionales;

// El widget real tarda unos segundos en entregar un token: acá el primero llega al dibujarse y los
// siguientes, solo cuando el test llama a issue().
function fakeTurnstile() {
  let issued = 0;
  let options: TurnstileRenderOptions | undefined;
  const issue = () => {
    issued += 1;
    options?.callback(`token-${issued}`);
  };
  const api = {
    render: vi.fn<TurnstileApi['render']>((_container, renderOptions) => {
      options = renderOptions;
      issue();
      return 'widget';
    }),
    reset: vi.fn<TurnstileApi['reset']>(),
    remove: vi.fn<TurnstileApi['remove']>(),
  };
  return { api, issue, load: () => Promise.resolve(api) };
}

async function renderForm({
  send = vi.fn<SendContact>().mockResolvedValue(undefined),
  ref,
}: { send?: SendContact; ref?: Ref<ContactFormHandle> } = {}) {
  const turnstile = fakeTurnstile();
  const view = render(
    <ContactForm
      professionals={professionals}
      send={send}
      loadTurnstile={turnstile.load}
      ref={ref}
    />,
  );
  await waitFor(() => expect(turnstile.api.render).toHaveBeenCalledOnce());
  return { ...view, turnstile, send };
}

const field = (name: string) => screen.getByRole('textbox', { name });
const radio = (name: string) => screen.getByRole('radio', { name });
const consent = () => screen.getByRole('checkbox', { name: /política de privacidad/ });
const legalNotice = () => screen.getByRole('checkbox', { name: /aviso legal/ });
const submitButton = () => screen.getByRole('button', { name: 'Enviar consulta' });

const type = (name: string, value: string) => {
  fireEvent.change(field(name), { target: { value } });
};

function fillValid() {
  type('Nombre y apellido', '  Juan Pérez ');
  type('Email', 'juan@correo.com');
  fireEvent.click(radio('Jurídica'));
  type('Mensaje', 'Necesito asesoramiento laboral.');
  fireEvent.click(consent());
  fireEvent.click(legalNotice());
}

const VALID_CONTACT = {
  nombre: 'Juan Pérez',
  email: 'juan@correo.com',
  telefono: '',
  area: 'juridica',
  mensaje: 'Necesito asesoramiento laboral.',
  consentimiento: true,
  avisoLegal: true,
  turnstileToken: 'token-1',
};

test('enviar vacío muestra el error de cada campo obligatorio y lleva el foco al primero', async () => {
  await renderForm();

  fireEvent.click(submitButton());

  expect(await screen.findByText(CONTACT_MESSAGES.nombre)).toBeVisible();
  expect(screen.getByText(CONTACT_MESSAGES.email)).toBeVisible();
  expect(screen.getByText(CONTACT_MESSAGES.area)).toBeVisible();
  expect(screen.getByText(CONTACT_MESSAGES.mensajeCorto)).toBeVisible();
  expect(screen.getByText(CONTACT_MESSAGES.consentimiento)).toBeVisible();
  expect(screen.getByText(CONTACT_MESSAGES.avisoLegal)).toBeVisible();
  expect(screen.queryByText(CONTACT_MESSAGES.telefono)).not.toBeInTheDocument();

  expect(field('Nombre y apellido')).toHaveAttribute('aria-invalid', 'true');
  expect(screen.getByRole('radiogroup', { name: 'Área de consulta' })).toHaveAttribute(
    'aria-invalid',
    'true',
  );
  expect(consent()).toHaveAttribute('aria-invalid', 'true');
  await waitFor(() => expect(field('Nombre y apellido')).toHaveFocus());
});

test('sin aceptar el aviso legal no envía, y el enlace se abre en otra pestaña', async () => {
  const { send } = await renderForm();
  fillValid();
  fireEvent.click(legalNotice());

  fireEvent.click(submitButton());

  expect(await screen.findByText(CONTACT_MESSAGES.avisoLegal)).toBeVisible();
  await waitFor(() => expect(legalNotice()).toHaveFocus());
  expect(send).not.toHaveBeenCalled();

  const link = screen.getByRole('link', { name: /aviso legal.*pestaña nueva/ });
  expect(link).toHaveAttribute('href', '/aviso-legal');
  expect(link).toHaveAttribute('target', '_blank');
});

test('un email o un teléfono mal escritos muestran su propio mensaje', async () => {
  await renderForm();
  fillValid();
  type('Email', 'juan@');
  type('Teléfono (opcional)', '12');

  fireEvent.click(submitButton());

  expect(await screen.findByText(CONTACT_MESSAGES.email)).toBeVisible();
  expect(screen.getByText(CONTACT_MESSAGES.telefono)).toBeVisible();
  await waitFor(() => expect(field('Email')).toHaveFocus());
});

test('el error desaparece cuando la persona corrige el campo', async () => {
  await renderForm();
  fireEvent.click(submitButton());
  await screen.findByText(CONTACT_MESSAGES.nombre);

  type('Nombre y apellido', 'Juan Pérez');

  await waitFor(() => expect(screen.queryByText(CONTACT_MESSAGES.nombre)).not.toBeInTheDocument());
  expect(field('Nombre y apellido')).not.toHaveAttribute('aria-invalid', 'true');
});

test('envía los datos limpios con el token y muestra la confirmación con el foco en el título', async () => {
  const { send } = await renderForm();
  fillValid();

  fireEvent.click(submitButton());

  const title = await screen.findByRole('heading', { name: 'Recibimos tu consulta' });
  expect(send).toHaveBeenCalledExactlyOnceWith(VALID_CONTACT);
  expect(title).toHaveFocus();
  expect(screen.getByText(/Gracias, Juan\./)).toBeVisible();
  expect(screen.getByText('juan@correo.com')).toBeVisible();
});

test('la confirmación ofrece el WhatsApp de las dos áreas para los temas urgentes', async () => {
  await renderForm();
  fillValid();
  fireEvent.click(submitButton());
  await screen.findByRole('heading', { name: 'Recibimos tu consulta' });

  expect(
    screen.getByRole('link', { name: 'Escribir por WhatsApp al área jurídica' }),
  ).toHaveAttribute('href', whatsappDeProfesional(professionals.juridica));
  expect(
    screen.getByRole('link', { name: 'Escribir por WhatsApp al área contable' }),
  ).toHaveAttribute('href', whatsappDeProfesional(professionals.contable));
});

test('mientras envía, el botón queda deshabilitado y un segundo envío no sale', async () => {
  let finish: (() => void) | undefined;
  const send = vi.fn<SendContact>(
    () =>
      new Promise<void>((resolve) => {
        finish = resolve;
      }),
  );
  const { container } = await renderForm({ send });
  fillValid();
  const form = container.querySelector('form');
  if (!form) throw new Error('Falta el formulario');

  fireEvent.submit(form);
  fireEvent.submit(form);

  const button = await screen.findByRole('button', { name: 'Enviando…' });
  expect(button).toBeDisabled();
  await waitFor(() => expect(send).toHaveBeenCalledOnce());

  act(() => finish?.());

  expect(await screen.findByRole('heading', { name: 'Recibimos tu consulta' })).toBeVisible();
  expect(send).toHaveBeenCalledOnce();
});

test('un error de validación del servidor marca el campo y pide otro token', async () => {
  const send = vi
    .fn<SendContact>()
    .mockRejectedValue(
      new ApiError('validation', 'Revisá los datos.', [
        { path: 'email', message: 'Ese email no existe.' },
      ]),
    );
  const { turnstile } = await renderForm({ send });
  fillValid();

  fireEvent.click(submitButton());

  expect(await screen.findByText('Ese email no existe.')).toBeVisible();
  expect(field('Email')).toHaveAttribute('aria-invalid', 'true');
  await waitFor(() => expect(field('Email')).toHaveFocus());
  await waitFor(() => expect(turnstile.api.reset).toHaveBeenCalledExactlyOnceWith('widget'));
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});

test('si Turnstile no valida, el error sale junto al widget y el reintento usa el token nuevo', async () => {
  const send = vi
    .fn<SendContact>()
    .mockRejectedValueOnce(
      new ApiError('validation', 'Revisá los datos.', [
        { path: 'turnstileToken', message: CONTACT_MESSAGES.turnstile },
      ]),
    )
    .mockResolvedValueOnce(undefined);
  const { turnstile } = await renderForm({ send });
  fillValid();

  fireEvent.click(submitButton());

  expect(await screen.findByText(CONTACT_MESSAGES.turnstile)).toBeVisible();
  await waitFor(() => expect(turnstile.api.reset).toHaveBeenCalledOnce());

  act(() => turnstile.issue());
  await waitFor(() =>
    expect(screen.queryByText(CONTACT_MESSAGES.turnstile)).not.toBeInTheDocument(),
  );
  fireEvent.click(submitButton());

  expect(await screen.findByRole('heading', { name: 'Recibimos tu consulta' })).toBeVisible();
  expect(send).toHaveBeenLastCalledWith({ ...VALID_CONTACT, turnstileToken: 'token-2' });
});

test('Turnstile se pide recién al acercarse al formulario', async () => {
  let approach = () => undefined as void;
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(notify: (entries: { isIntersecting: boolean }[]) => void) {
        approach = () => notify([{ isIntersecting: true }]);
      }
      observe = () => undefined;
      disconnect = () => undefined;
    },
  );
  const turnstile = fakeTurnstile();
  const load = vi.fn(turnstile.load);

  render(<ContactForm professionals={professionals} send={vi.fn()} loadTurnstile={load} />);
  expect(load).not.toHaveBeenCalled();
  act(() => approach());

  await waitFor(() => expect(turnstile.api.render).toHaveBeenCalledOnce());
  vi.unstubAllGlobals();
});

test('si Turnstile no carga, "Reintentar" lo vuelve a pedir sin perder lo escrito', async () => {
  const turnstile = fakeTurnstile();
  const load = vi
    .fn(turnstile.load)
    .mockRejectedValueOnce(new Error('No se pudo cargar Turnstile.'));
  const send = vi.fn<SendContact>().mockResolvedValue(undefined);
  render(<ContactForm professionals={professionals} send={send} loadTurnstile={load} />);
  fillValid();

  fireEvent.click(await screen.findByRole('button', { name: 'Reintentar' }));

  await waitFor(() => expect(turnstile.api.render).toHaveBeenCalledOnce());
  expect(screen.queryByText(/No pudimos cargar la verificación/)).not.toBeInTheDocument();
  expect(document.body).not.toHaveFocus();
  fireEvent.click(submitButton());
  await waitFor(() => expect(send).toHaveBeenCalledExactlyOnceWith(VALID_CONTACT));
});

test('si Turnstile rechaza la clave de sitio, avisa y ofrece "Reintentar"', async () => {
  const turnstile = fakeTurnstile();
  turnstile.api.render.mockImplementationOnce(() => {
    throw new Error('Clave de sitio inválida.');
  });

  render(
    <ContactForm professionals={professionals} send={vi.fn()} loadTurnstile={turnstile.load} />,
  );

  expect(await screen.findByText(/No pudimos cargar la verificación/)).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Reintentar' })).toBeInTheDocument();
});

test.each([
  ['demasiados intentos', new ApiError('server', CONTACT_MESSAGES.demasiadosIntentos)],
  ['el envío falló', new ApiError('server', CONTACT_MESSAGES.envioFallido)],
  ['no hay conexión', new ApiError('network', 'No pudimos conectarnos.')],
])('si %s, avisa y ofrece escribir por WhatsApp al área elegida', async (_, error) => {
  const { turnstile } = await renderForm({ send: vi.fn<SendContact>().mockRejectedValue(error) });
  fillValid();

  fireEvent.click(submitButton());

  const alert = await screen.findByRole('alert');
  expect(within(alert).getByText(error.message)).toBeVisible();
  expect(
    within(alert).getByRole('link', { name: 'Escribir por WhatsApp al área jurídica' }),
  ).toHaveAttribute('href', whatsappDeProfesional(professionals.juridica));
  await waitFor(() => expect(turnstile.api.reset).toHaveBeenCalledOnce());
  expect(field('Mensaje')).toHaveValue('Necesito asesoramiento laboral.');
});

test('"Dejar un mensaje" elige el área y precarga el mensaje', async () => {
  const ref = createRef<ContactFormHandle>();
  await renderForm({ ref });

  act(() => ref.current?.applyService('contable', { titulo: 'Monotributo' }));

  expect(radio('Contable')).toBeChecked();
  expect(field('Mensaje')).toHaveValue('Consulta sobre Monotributo: ');
});

test('"Enviar otra consulta" vuelve al formulario vacío con el foco en el nombre', async () => {
  const { turnstile } = await renderForm();
  fillValid();
  fireEvent.click(submitButton());
  await screen.findByRole('heading', { name: 'Recibimos tu consulta' });

  fireEvent.click(screen.getByRole('button', { name: 'Enviar otra consulta' }));

  expect(field('Nombre y apellido')).toHaveValue('');
  expect(field('Email')).toHaveValue('');
  expect(radio('Jurídica')).not.toBeChecked();
  expect(field('Mensaje')).toHaveValue('');
  expect(consent()).not.toBeChecked();
  await waitFor(() => expect(field('Nombre y apellido')).toHaveFocus());
  await waitFor(() => expect(turnstile.api.render).toHaveBeenCalledTimes(2));
});

test('"Dejar un mensaje" después de enviar vuelve al formulario con el área elegida', async () => {
  const ref = createRef<ContactFormHandle>();
  await renderForm({ ref });
  fillValid();
  fireEvent.click(submitButton());
  await screen.findByRole('heading', { name: 'Recibimos tu consulta' });

  act(() => ref.current?.applyService('contable', { titulo: 'Monotributo' }));

  expect(radio('Contable')).toBeChecked();
  expect(field('Mensaje')).toHaveValue('Consulta sobre Monotributo: ');
  expect(field('Nombre y apellido')).toHaveValue('');
});
