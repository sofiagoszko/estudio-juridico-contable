import type { DatosSecciones } from '@shared/content/sections';
import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { adminSectionPath } from '@/config';
import { SAVED_MESSAGE } from '@/features/admin/sections/SaveBar';
import { defaultHandlers, mockApi, renderPanel } from '@/features/admin/test-helpers';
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

const SECTION_PATH = '/api/admin/content/seo';
const UPLOAD_PATH = '/api/admin/media?uso=seo';
const HASH = 'a'.repeat(64);
const NEW_IMAGE = 'seo/0f8e2c1a-1111-4222-8333-444455556666.jpg';
const SEO: DatosSecciones['seo'] = {
  titulo: 'Estudio Integral Jurídico-Contable',
  descripcion: 'Asesoramiento jurídico, contable e impositivo.',
  imagen: 'hero-luz.jpg',
};

const jsonBody = (init?: RequestInit): unknown =>
  typeof init?.body === 'string' ? JSON.parse(init.body) : undefined;

async function openSeo() {
  const fetchMock = mockApi({
    ...defaultHandlers(),
    [SECTION_PATH]: (init) =>
      init?.method === 'PUT'
        ? Response.json({ hash: 'b'.repeat(64) })
        : Response.json({ seccion: 'seo', data: SEO, hash: HASH }),
    [UPLOAD_PATH]: () => Response.json({ clave: NEW_IMAGE }, { status: 201 }),
  });
  renderPanel(adminSectionPath('seo'));
  await screen.findByLabelText('Descripción');

  return () =>
    fetchMock.mock.calls
      .filter(([, init]) => init?.method === 'PUT')
      .map(([, init]) => jsonBody(init));
}

const preview = () => {
  const figure = screen.getByText('Así se ve al compartir el enlace').closest('figure');
  if (!(figure instanceof HTMLElement)) throw new Error('Falta la vista previa');
  return figure;
};

const saveButton = () => screen.getByRole('button', { name: 'Guardar' });

beforeEach(() => {
  vi.mocked(decodeImage).mockResolvedValue({ width: 4000, height: 3000, close: vi.fn() });
  vi.mocked(renderImage).mockImplementation((_source, _crop, target, format) =>
    Promise.resolve(new Blob([`${target.width}x${target.height}`], { type: format })),
  );
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

test('el título cuenta hasta 60 caracteres y la descripción hasta 160', async () => {
  await openSeo();

  expect(screen.getByLabelText('Título')).toHaveAccessibleDescription(
    expect.stringContaining('34 de 60 caracteres'),
  );
  expect(screen.getByLabelText('Descripción')).toHaveAccessibleDescription(
    expect.stringContaining('46 de 160 caracteres'),
  );
});

test('un título de más de 60 caracteres no se guarda y explica cómo corregirlo', async () => {
  const putBodies = await openSeo();

  fireEvent.change(screen.getByLabelText('Título'), { target: { value: 'a'.repeat(61) } });
  fireEvent.click(saveButton());

  expect(
    await screen.findByText('Acortá el título para buscadores: admite hasta 60 caracteres.'),
  ).toBeVisible();
  expect(screen.getByLabelText('Título')).toHaveAccessibleDescription(
    expect.stringContaining('sobran 1'),
  );
  expect(putBodies()).toEqual([]);
});

test('la vista previa muestra la imagen, el título y la descripción mientras se escriben', async () => {
  await openSeo();

  expect(preview().querySelector('img')).toHaveAttribute('src', '/media/hero-luz.jpg');
  expect(preview()).toHaveTextContent(SEO.titulo);

  fireEvent.change(screen.getByLabelText('Descripción'), {
    target: { value: 'Consultas jurídicas y contables en La Plata.' },
  });

  expect(preview()).toHaveTextContent('Consultas jurídicas y contables en La Plata.');
});

test('subir la imagen la genera en JPG de 1200 × 630 y Guardar la publica', async () => {
  const putBodies = await openSeo();

  fireEvent.change(document.querySelector('input[type="file"]') ?? document.body, {
    target: { files: [new File([new Uint8Array(16)], 'foto.jpg', { type: 'image/jpeg' })] },
  });
  fireEvent.click(await screen.findByRole('button', { name: 'Usar esta foto' }));

  expect(await screen.findByText('Foto lista. Se publica cuando toques Guardar.')).toBeVisible();
  expect(vi.mocked(renderImage).mock.calls.map(([, , target, format]) => [target, format])).toEqual(
    [[{ width: 1200, height: 630 }, 'image/jpeg']],
  );
  expect(
    await within(screen.getByRole('complementary', { name: 'Menú del panel' })).findByRole('link', {
      name: 'SEO (con cambios sin guardar)',
    }),
  ).toBeInTheDocument();
  expect(preview().querySelector('img')).toHaveAttribute('src', `/media/${NEW_IMAGE}`);

  fireEvent.click(saveButton());

  expect(await screen.findByText(SAVED_MESSAGE)).toBeInTheDocument();
  expect(putBodies()).toEqual([{ hash: HASH, data: { ...SEO, imagen: NEW_IMAGE } }]);
});
