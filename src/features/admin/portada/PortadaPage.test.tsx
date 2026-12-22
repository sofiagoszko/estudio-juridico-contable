import type { DatosSecciones } from '@shared/content/sections';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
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

const SECTION_PATH = '/api/admin/content/portada';
const UPLOAD_PATH = '/api/admin/media?uso=portada';
const UPLOAD_MOBILE_PATH = '/api/admin/media?uso=portada-movil';
const HASH = 'a'.repeat(64);
const NEW_PHOTO = 'portada/0f8e2c1a-1111-4222-8333-444455556666.webp';
const NEW_MOBILE_PHOTO = 'portada-movil/0f8e2c1a-1111-4222-8333-444455556666.webp';
const PORTADA: DatosSecciones['portada'] = {
  rotulo: 'Abogacía · Contabilidad e impuestos',
  titulo: 'Estudio Integral',
  subtitulo: 'Asesoramiento jurídico y contable en La Plata.',
  imagen: 'hero-luz.webp',
  imagenMovil: 'hero-luz-movil.webp',
};

const jsonBody = (init?: RequestInit): unknown =>
  typeof init?.body === 'string' ? JSON.parse(init.body) : undefined;

const photo = (type = 'image/jpeg') => new File([new Uint8Array(16)], 'foto.jpg', { type });

const decoded = (width: number, height: number) => ({ width, height, close: vi.fn() });

async function openPortada(handlers: ApiHandlers = {}) {
  const fetchMock = mockApi({
    ...defaultHandlers(),
    [SECTION_PATH]: (init) =>
      init?.method === 'PUT'
        ? Response.json({ hash: 'b'.repeat(64) })
        : Response.json({ seccion: 'portada', data: PORTADA, hash: HASH }),
    [UPLOAD_PATH]: () => Response.json({ clave: NEW_PHOTO }, { status: 201 }),
    [UPLOAD_MOBILE_PATH]: () => Response.json({ clave: NEW_MOBILE_PHOTO }, { status: 201 }),
    ...handlers,
  });
  renderPanel(adminSectionPath('portada'));
  await screen.findByLabelText('Título');

  const calls = (method: string) =>
    fetchMock.mock.calls.filter(([, init]) => init?.method === method);

  return {
    putBodies: () => calls('PUT').map(([, init]) => jsonBody(init)),
    uploads: () => calls('POST'),
  };
}

function choosePhoto(file = photo()) {
  const input = document.querySelector('input[type="file"]');
  if (!(input instanceof HTMLInputElement)) throw new Error('Falta el campo de archivo');
  fireEvent.change(input, { target: { files: [file] } });
}

async function heroIn(view: 'En la computadora' | 'En el celular') {
  const figure = screen.getByText(view).closest('figure');
  return waitFor(() => {
    const hero = figure?.querySelector('iframe')?.contentDocument?.querySelector('section');
    if (!hero) throw new Error(`Falta la portada ${view}`);
    return hero;
  });
}

const saveButton = () => screen.getByRole('button', { name: 'Guardar' });
const sidebar = () => within(screen.getByRole('complementary', { name: 'Menú del panel' }));

beforeEach(() => {
  vi.mocked(decodeImage).mockResolvedValue(decoded(4000, 3000));
  vi.mocked(renderImage).mockImplementation((_source, _crop, target, format) =>
    Promise.resolve(new Blob([`${target.width}x${target.height}`], { type: format })),
  );
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

test('muestra los textos con sus contadores', async () => {
  await openPortada();

  expect(screen.getByLabelText('Rótulo')).toHaveValue(PORTADA.rotulo);
  expect(screen.getByLabelText('Título')).toHaveAccessibleDescription(
    expect.stringContaining('16 de 80 caracteres'),
  );
  expect(screen.getByLabelText('Subtítulo')).toHaveValue(PORTADA.subtitulo);
  expect(saveButton()).toBeDisabled();
});

test('la vista previa es la portada del sitio, en computadora y en celular', async () => {
  await openPortada();

  for (const view of ['En la computadora', 'En el celular'] as const) {
    const hero = await heroIn(view);
    expect(hero).toHaveTextContent(PORTADA.rotulo);
    expect(hero).toHaveTextContent(PORTADA.titulo);
    expect(hero).toHaveTextContent(PORTADA.subtitulo);
    expect(hero.querySelector('img')).toHaveAttribute('src', '/media/hero-luz.webp');
    expect(hero.querySelector('source')).toHaveAttribute('srcset', '/media/hero-luz-movil.webp');
  }
});

test('la vista previa cambia mientras se escribe', async () => {
  await openPortada();

  fireEvent.change(screen.getByLabelText('Subtítulo'), { target: { value: 'Otro subtítulo' } });

  expect(await heroIn('En el celular')).toHaveTextContent('Otro subtítulo');
});

test('guardar envía la portada con el hash con el que se editó', async () => {
  const { putBodies } = await openPortada();

  fireEvent.change(screen.getByLabelText('Título'), { target: { value: 'Estudio Nuevo' } });
  fireEvent.click(saveButton());

  expect(await screen.findByText(SAVED_MESSAGE)).toBeInTheDocument();
  expect(putBodies()).toEqual([{ hash: HASH, data: { ...PORTADA, titulo: 'Estudio Nuevo' } }]);
});

describe('foto de fondo', () => {
  test('subir una foto marca la sección con cambios sin guardar, y Guardar la publica', async () => {
    const { putBodies, uploads } = await openPortada();

    choosePhoto();
    expect(await screen.findByRole('heading', { name: 'Elegí cómo se ve la foto' })).toHaveFocus();
    expect(screen.getByRole('button', { name: 'Mover la foto' })).toBeVisible();
    expect((await heroIn('En la computadora')).querySelector('canvas')).not.toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Usar esta foto' }));

    expect(await screen.findByText('Foto lista. Se publica cuando toques Guardar.')).toBeVisible();
    expect(
      await sidebar().findByRole('link', { name: 'Portada (con cambios sin guardar)' }),
    ).toBeInTheDocument();
    expect(saveButton()).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Cambiar foto' })).toHaveFocus();
    const hero = await heroIn('En la computadora');
    expect(hero.querySelector('img')).toHaveAttribute('src', `/media/${NEW_PHOTO}`);
    expect(hero.querySelector('source')).toHaveAttribute('srcset', `/media/${NEW_MOBILE_PHOTO}`);
    expect(uploads().map(([url]) => url)).toEqual([UPLOAD_PATH, UPLOAD_MOBILE_PATH]);
    expect(putBodies()).toEqual([]);

    fireEvent.click(saveButton());

    expect(await screen.findByText(SAVED_MESSAGE)).toBeInTheDocument();
    expect(putBodies()).toEqual([
      { hash: HASH, data: { ...PORTADA, imagen: NEW_PHOTO, imagenMovil: NEW_MOBILE_PHOTO } },
    ]);
    expect(screen.queryByText('Foto lista. Se publica cuando toques Guardar.')).toBeNull();
  });

  test('genera la versión grande y la del celular del mismo recorte, en WebP', async () => {
    await openPortada();

    choosePhoto();
    fireEvent.click(await screen.findByRole('button', { name: 'Usar esta foto' }));
    await screen.findByText('Foto lista. Se publica cuando toques Guardar.');

    const calls = vi.mocked(renderImage).mock.calls;
    expect(calls.map(([, , target, format]) => [target, format])).toEqual([
      [{ width: 1920, height: 800 }, 'image/webp'],
      [{ width: 960, height: 400 }, 'image/webp'],
    ]);
    expect(calls[1]?.[1]).toEqual(calls[0]?.[1]);
  });

  test('con las flechas del teclado se elige qué parte de la foto se ve', async () => {
    vi.mocked(decodeImage).mockResolvedValue(decoded(4800, 3000));
    await openPortada();

    choosePhoto();
    fireEvent.keyDown(await screen.findByRole('button', { name: 'Mover la foto' }), {
      key: 'ArrowUp',
    });
    fireEvent.click(screen.getByRole('button', { name: 'Usar esta foto' }));
    await screen.findByText('Foto lista. Se publica cuando toques Guardar.');

    const crop = vi.mocked(renderImage).mock.calls[0]?.[1];
    expect(crop).toMatchObject({ x: 0, width: 4800, height: 2000 });
    expect(crop?.y).toBeCloseTo(740);
  });

  test('una foto de 512 píxeles de alto alcanza para la portada', async () => {
    vi.mocked(decodeImage).mockResolvedValue(decoded(1229, 512));
    await openPortada();

    choosePhoto();

    expect(await screen.findByRole('button', { name: 'Usar esta foto' })).toBeEnabled();
  });

  test('una foto más chica que la medida final se acepta y se agranda', async () => {
    vi.mocked(decodeImage).mockResolvedValue(decoded(1440, 600));
    await openPortada();

    choosePhoto();
    fireEvent.click(await screen.findByRole('button', { name: 'Usar esta foto' }));
    await screen.findByText('Foto lista. Se publica cuando toques Guardar.');

    expect(screen.queryByRole('button', { name: 'Mover la foto' })).toBeNull();
    expect(vi.mocked(renderImage).mock.calls[0]?.slice(1, 3)).toEqual([
      { x: 0, y: 0, width: 1440, height: 600 },
      { width: 1920, height: 800 },
    ]);
  });

  test('un archivo que no es JPG ni PNG se rechaza sin leerlo', async () => {
    const { uploads } = await openPortada();

    choosePhoto(photo('application/pdf'));

    expect(
      await screen.findByText('Ese archivo no es una foto. Elegí un archivo JPG o PNG.'),
    ).toBeVisible();
    expect(decodeImage).not.toHaveBeenCalled();
    expect(uploads()).toEqual([]);
  });

  test('un archivo que el navegador no puede leer se rechaza', async () => {
    const { ImageError } =
      await vi.importActual<typeof import('@/lib/image-processing')>('@/lib/image-processing');
    vi.mocked(decodeImage).mockRejectedValue(new ImageError('not-image'));
    await openPortada();

    choosePhoto();

    expect(
      await screen.findByText('Ese archivo no es una foto. Elegí un archivo JPG o PNG.'),
    ).toBeVisible();
  });

  test('una foto chica se rechaza con la medida mínima', async () => {
    const image = decoded(1200, 800);
    vi.mocked(decodeImage).mockResolvedValue(image);
    const { uploads } = await openPortada();

    choosePhoto();

    expect(
      await screen.findByText(
        'La foto es demasiado chica. Elegí una de al menos 1229 × 512 píxeles.',
      ),
    ).toBeVisible();
    expect(image.close).toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: 'Usar esta foto' })).toBeNull();
    expect(uploads()).toEqual([]);
  });

  test('si falla la subida, lo dice y la sección no cambia', async () => {
    await openPortada({
      [UPLOAD_MOBILE_PATH]: () => Promise.reject(new TypeError('Failed to fetch')),
    });

    choosePhoto();
    fireEvent.click(await screen.findByRole('button', { name: 'Usar esta foto' }));

    expect(
      await screen.findByText(
        'No pudimos subir la foto. No pudimos conectarnos. Revisá tu conexión a internet y probá de nuevo.',
      ),
    ).toBeVisible();
    expect(screen.getByRole('button', { name: 'Usar esta foto' })).toBeEnabled();
    expect(sidebar().getByRole('link', { name: 'Portada' })).toBeInTheDocument();
    expect(saveButton()).toBeDisabled();
  });

  test('"Cancelar" cierra el recorte sin subir nada y libera la foto', async () => {
    const image = decoded(4000, 3000);
    vi.mocked(decodeImage).mockResolvedValue(image);
    const { uploads } = await openPortada();

    choosePhoto();
    await screen.findByRole('heading', { name: 'Elegí cómo se ve la foto' });
    const cancel = screen.getAllByRole('button', { name: 'Cancelar' })[0];
    if (!cancel) throw new Error('Falta Cancelar');
    fireEvent.click(cancel);

    await waitFor(() => expect(screen.getByRole('button', { name: 'Cambiar foto' })).toHaveFocus());
    expect(image.close).toHaveBeenCalled();
    expect(uploads()).toEqual([]);
    expect(saveButton()).toBeDisabled();
  });
});
