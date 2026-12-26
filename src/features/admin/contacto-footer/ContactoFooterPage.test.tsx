import type { DatosSecciones } from '@shared/content/sections';
import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { adminSectionPath } from '@/config';
import { SAVED_MESSAGE } from '@/features/admin/sections/SaveBar';
import {
  type ApiHandlers,
  defaultHandlers,
  mockApi,
  renderPanel,
} from '@/features/admin/test-helpers';

const SECTION_PATH = '/api/admin/content/contacto-footer';
const HASH = 'a'.repeat(64);
const CONTACTO_FOOTER: DatosSecciones['contacto-footer'] = {
  contacto: {
    texto: 'Escribinos y te respondemos dentro de las 48 horas hábiles.',
    horario: 'Lunes a viernes de 9 a 18 hs',
  },
  footer: { descripcion: 'Asesoramiento jurídico, contable e impositivo.' },
};

const jsonBody = (init?: RequestInit): unknown =>
  typeof init?.body === 'string' ? JSON.parse(init.body) : undefined;

async function openContactoFooter(handlers: ApiHandlers = {}) {
  const fetchMock = mockApi({
    ...defaultHandlers(),
    [SECTION_PATH]: (init) =>
      init?.method === 'PUT'
        ? Response.json({ hash: 'b'.repeat(64) })
        : Response.json({ seccion: 'contacto-footer', data: CONTACTO_FOOTER, hash: HASH }),
    ...handlers,
  });
  renderPanel(adminSectionPath('contacto-footer'));
  await screen.findByLabelText('Horario de atención');

  return () =>
    fetchMock.mock.calls
      .filter(([, init]) => init?.method === 'PUT')
      .map(([url, init]) => ({ url, body: jsonBody(init) }));
}

const footer = () => within(screen.getByRole('region', { name: 'Footer' }));
const saveButton = () => screen.getByRole('button', { name: 'Guardar' });

afterEach(() => {
  vi.restoreAllMocks();
});

test('separa los campos de Contacto y los del footer', async () => {
  await openContactoFooter();

  const contacto = within(screen.getByRole('region', { name: 'Contacto' }));
  expect(contacto.getByLabelText('Texto de introducción')).toHaveValue(
    CONTACTO_FOOTER.contacto.texto,
  );
  expect(contacto.getByLabelText('Horario de atención')).toHaveAccessibleDescription(
    expect.stringContaining('28 de 120 caracteres'),
  );
  expect(footer().getByLabelText('Descripción')).toHaveValue(CONTACTO_FOOTER.footer.descripcion);
});

test('guardar envía solo esta sección, con Contacto y el footer juntos', async () => {
  const puts = await openContactoFooter();

  fireEvent.change(footer().getByLabelText('Descripción'), {
    target: { value: 'Asesoramiento para particulares.' },
  });
  fireEvent.click(saveButton());

  expect(await screen.findByText(SAVED_MESSAGE)).toBeInTheDocument();
  expect(puts()).toEqual([
    {
      url: SECTION_PATH,
      body: {
        hash: HASH,
        data: { ...CONTACTO_FOOTER, footer: { descripcion: 'Asesoramiento para particulares.' } },
      },
    },
  ]);
});

test('un 400 del footer marca su campo', async () => {
  await openContactoFooter({
    [SECTION_PATH]: (init) =>
      init?.method === 'PUT'
        ? Response.json(
            {
              error: {
                code: 'bad_request',
                message: 'Hay datos que corregir. Revisá los campos marcados.',
                fields: [
                  {
                    path: 'data.footer.descripcion',
                    message: 'Acortá la descripción del footer: admite hasta 300 caracteres.',
                  },
                ],
              },
            },
            { status: 400 },
          )
        : Response.json({ seccion: 'contacto-footer', data: CONTACTO_FOOTER, hash: HASH }),
  });

  fireEvent.change(footer().getByLabelText('Descripción'), { target: { value: 'Otra' } });
  fireEvent.click(saveButton());

  const descripcion = footer().getByLabelText('Descripción');
  expect(
    await screen.findByText('Acortá la descripción del footer: admite hasta 300 caracteres.'),
  ).toBeVisible();
  expect(descripcion).toHaveAttribute('aria-invalid', 'true');
  expect(descripcion).toHaveFocus();
});
