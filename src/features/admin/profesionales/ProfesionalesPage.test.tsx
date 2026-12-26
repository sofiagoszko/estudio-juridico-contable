import ejemplo from '@shared/content/ejemplo.json';
import { type Area, contentSchema } from '@shared/content/schema';
import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { adminSectionPath } from '@/config';
import { SAVED_MESSAGE } from '@/features/admin/sections/SaveBar';
import {
  type ApiHandlers,
  defaultHandlers,
  mockApi,
  renderPanel,
} from '@/features/admin/test-helpers';
import { decodeImage, renderImage } from '@/lib/image-processing';

vi.mock('@/lib/image-processing', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/image-processing')>()),
  decodeImage: vi.fn(),
  renderImage: vi.fn(),
}));

vi.mock('@/features/admin/media/CropEditor', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/features/admin/media/CropEditor')>()),
  CropCanvas: ({ className }: { className?: string }) => <canvas className={className} />,
}));

const SECTION_PATH = '/api/admin/content/profesionales';
const UPLOAD_PATH = '/api/admin/media?uso=profesional';
const HASH = 'a'.repeat(64);
const NEW_PHOTO = 'profesional/0f8e2c1a-1111-4222-8333-444455556666.webp';
const { profesionales: PROFESIONALES } = contentSchema.parse(ejemplo);
const WHATSAPP_ERROR =
  'El WhatsApp no es válido. Escribí 549, la característica sin el 0 y el número sin el 15, todo junto. Por ejemplo, 5492215550101.';

const jsonBody = (init?: RequestInit): unknown =>
  typeof init?.body === 'string' ? JSON.parse(init.body) : undefined;

async function openProfesionales(handlers: ApiHandlers = {}) {
  const fetchMock = mockApi({
    ...defaultHandlers(),
    [SECTION_PATH]: (init) =>
      init?.method === 'PUT'
        ? Response.json({ hash: 'b'.repeat(64) })
        : Response.json({ seccion: 'profesionales', data: PROFESIONALES, hash: HASH }),
    [UPLOAD_PATH]: () => Response.json({ clave: NEW_PHOTO }, { status: 201 }),
    ...handlers,
  });
  renderPanel(adminSectionPath('profesionales'));
  await screen.findAllByLabelText('Nombre');

  return () =>
    fetchMock.mock.calls
      .filter(([, init]) => init?.method === 'PUT')
      .map(([, init]) => jsonBody(init));
}

const AREA_NAMES = { juridica: /^Área jurídica/, contable: /^Área contable/ };
const tab = (area: Area) => screen.getByRole('tab', { name: AREA_NAMES[area] });
const ficha = (area: Area) => within(screen.getByRole('tabpanel', { name: AREA_NAMES[area] }));
const abrir = (area: Area) => {
  fireEvent.click(tab(area));
  return ficha(area);
};
const esperarFicha = async (area: Area) =>
  within(await screen.findByRole('tabpanel', { name: AREA_NAMES[area] }));

const saveButton = () => screen.getByRole('button', { name: 'Guardar' });

beforeEach(() => {
  vi.mocked(decodeImage).mockResolvedValue({ width: 2000, height: 3000, close: vi.fn() });
  vi.mocked(renderImage).mockImplementation((_source, _crop, target, format) =>
    Promise.resolve(new Blob([`${target.width}x${target.height}`], { type: format })),
  );
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

test('una pestaña por área: se ve una profesional por vez y no hay campo para cambiar el área', async () => {
  await openProfesionales();

  expect(tab('juridica')).toHaveAttribute('aria-selected', 'true');
  expect(ficha('juridica').getByLabelText('Nombre')).toHaveValue('Dra. Laura Fernández');
  expect(screen.queryByRole('tabpanel', { name: AREA_NAMES.contable })).toBeNull();
  expect(screen.queryByLabelText('Área')).toBeNull();

  const contable = abrir('contable');

  expect(tab('contable')).toHaveAttribute('aria-selected', 'true');
  expect(contable.getByLabelText('Nombre')).toHaveValue('Carolina Díaz');
  expect(contable.getByLabelText('Descripción')).toHaveAccessibleDescription(
    expect.stringContaining('de 400 caracteres'),
  );
  expect(screen.queryByRole('tabpanel', { name: AREA_NAMES.juridica })).toBeNull();
});

test('las flechas del teclado pasan de una pestaña a la otra', async () => {
  await openProfesionales();

  fireEvent.keyDown(tab('juridica'), { key: 'ArrowRight' });

  expect(tab('contable')).toHaveFocus();
  expect(tab('contable')).toHaveAttribute('aria-selected', 'true');
  expect(tab('juridica')).toHaveAttribute('tabindex', '-1');

  fireEvent.keyDown(tab('contable'), { key: 'ArrowRight' });

  expect(tab('juridica')).toHaveFocus();
  expect(ficha('juridica').getByLabelText('Nombre')).toBeVisible();
});

test('el WhatsApp se valida mientras se escribe y, si es válido, muestra el enlace', async () => {
  await openProfesionales();
  const whatsapp = ficha('juridica').getByLabelText('WhatsApp');

  expect(ficha('juridica').getByText('Así queda el enlace: wa.me/5492215550101')).toBeVisible();

  fireEvent.change(whatsapp, { target: { value: '221 555-0101' } });

  expect(await ficha('juridica').findByText(WHATSAPP_ERROR)).toBeVisible();
  expect(whatsapp).toHaveAttribute('aria-invalid', 'true');
  expect(ficha('juridica').queryByText(/Así queda el enlace/)).toBeNull();

  fireEvent.change(whatsapp, { target: { value: '5492215559999' } });

  expect(
    await ficha('juridica').findByText('Así queda el enlace: wa.me/5492215559999'),
  ).toBeVisible();
  expect(ficha('juridica').queryByText(WHATSAPP_ERROR)).toBeNull();
  const link = ficha('juridica').getByRole<HTMLAnchorElement>('link', {
    name: 'Probar enlace (se abre en otra pestaña)',
  });
  expect(new URL(link.href).pathname).toBe('/5492215559999');
  expect(new URL(link.href).searchParams.get('text')).toBe(
    'Hola Laura, quiero hacer una consulta.',
  );
});

test('un email inválido en la otra pestaña no se envía: se pasa a esa pestaña y se marca', async () => {
  const putBodies = await openProfesionales();

  fireEvent.change(abrir('contable').getByLabelText('Email'), {
    target: { value: 'contable@estudio' },
  });
  abrir('juridica');
  fireEvent.click(saveButton());

  expect(
    await (
      await esperarFicha('contable')
    ).findByText(
      'El email no parece válido. Revisá que tenga @ y un dominio, por ejemplo nombre@correo.com.',
    ),
  ).toBeVisible();
  expect(tab('contable')).toHaveAttribute('aria-selected', 'true');
  expect(tab('contable')).toHaveAccessibleName('Área contable (con datos para corregir)');
  expect(tab('juridica')).toHaveAccessibleName('Área jurídica');
  expect(ficha('contable').getByLabelText('Email')).toHaveFocus();
  expect(putBodies()).toEqual([]);
});

test('guardar envía las dos profesionales por área', async () => {
  const putBodies = await openProfesionales();

  fireEvent.change(abrir('contable').getByLabelText('Teléfono'), {
    target: { value: '+54 9 221 555-0199' },
  });
  fireEvent.click(saveButton());

  expect(await screen.findByText(SAVED_MESSAGE)).toBeInTheDocument();
  expect(putBodies()).toEqual([
    {
      hash: HASH,
      data: {
        ...PROFESIONALES,
        contable: { ...PROFESIONALES.contable, telefono: '+54 9 221 555-0199' },
      },
    },
  ]);
});

test('un 400 marca el campo de la profesional que corresponde', async () => {
  await openProfesionales({
    [SECTION_PATH]: (init) =>
      init?.method === 'PUT'
        ? Response.json(
            {
              error: {
                code: 'bad_request',
                message: 'Hay datos que corregir. Revisá los campos marcados.',
                fields: [{ path: 'data.contable.email', message: 'Ese mail no existe.' }],
              },
            },
            { status: 400 },
          )
        : Response.json({ seccion: 'profesionales', data: PROFESIONALES, hash: HASH }),
  });

  fireEvent.change(ficha('juridica').getByLabelText('Nombre'), {
    target: { value: 'Dra. Laura Fernández Paz' },
  });
  fireEvent.click(saveButton());

  expect(await (await esperarFicha('contable')).findByText('Ese mail no existe.')).toBeVisible();
  expect(tab('contable')).toHaveAttribute('aria-selected', 'true');
  expect(ficha('contable').getByLabelText('Email')).toHaveFocus();
  expect(abrir('juridica').getByLabelText('Email')).not.toHaveAttribute('aria-invalid');
});

test('subir la foto la genera de 800 × 1000 y marca la sección con cambios sin guardar', async () => {
  const putBodies = await openProfesionales();

  const input = abrir('contable').getByRole('group', { name: 'Foto' }).querySelector('input');
  fireEvent.change(input ?? document.body, {
    target: { files: [new File([new Uint8Array(16)], 'foto.jpg', { type: 'image/jpeg' })] },
  });
  fireEvent.click(await screen.findByRole('button', { name: 'Usar esta foto' }));

  expect(await screen.findByText('Foto lista. Se publica cuando toques Guardar.')).toBeVisible();
  expect(vi.mocked(renderImage).mock.calls.map(([, , target, format]) => [target, format])).toEqual(
    [[{ width: 800, height: 1000 }, 'image/webp']],
  );
  expect(
    await within(screen.getByRole('complementary', { name: 'Menú del panel' })).findByRole('link', {
      name: 'Profesionales (con cambios sin guardar)',
    }),
  ).toBeInTheDocument();

  fireEvent.click(saveButton());

  expect(await screen.findByText(SAVED_MESSAGE)).toBeInTheDocument();
  expect(putBodies()).toEqual([
    {
      hash: HASH,
      data: { ...PROFESIONALES, contable: { ...PROFESIONALES.contable, foto: NEW_PHOTO } },
    },
  ]);
});
