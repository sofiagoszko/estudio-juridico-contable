import type { DatosSecciones } from '@shared/content/sections';
import { fireEvent, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { adminSectionPath } from '@/config';
import { SAVED_MESSAGE } from '@/features/admin/sections/SaveBar';
import {
  type ApiHandlers,
  defaultHandlers,
  mockApi,
  renderPanel,
} from '@/features/admin/test-helpers';

const SECTION_PATH = '/api/admin/content/nosotras';
const HASH = 'a'.repeat(64);
const NOSOTRAS: DatosSecciones['nosotras'] = {
  rotulo: 'Quiénes somos',
  titulo: 'Sobre nosotras',
  texto: 'Somos una abogada y una asesora impositiva.',
};

const jsonBody = (init?: RequestInit): unknown =>
  typeof init?.body === 'string' ? JSON.parse(init.body) : undefined;

async function openNosotras(handlers: ApiHandlers = {}) {
  const fetchMock = mockApi({
    ...defaultHandlers(),
    [SECTION_PATH]: (init) =>
      init?.method === 'PUT'
        ? Response.json({ hash: 'b'.repeat(64) })
        : Response.json({ seccion: 'nosotras', data: NOSOTRAS, hash: HASH }),
    ...handlers,
  });
  renderPanel(adminSectionPath('nosotras'));
  await screen.findByLabelText('Texto');

  return () =>
    fetchMock.mock.calls
      .filter(([, init]) => init?.method === 'PUT')
      .map(([, init]) => jsonBody(init));
}

const saveButton = () => screen.getByRole('button', { name: 'Guardar' });

afterEach(() => {
  vi.restoreAllMocks();
});

test('muestra los textos con sus contadores', async () => {
  await openNosotras();

  expect(screen.getByLabelText('Rótulo')).toHaveValue(NOSOTRAS.rotulo);
  expect(screen.getByLabelText('Título')).toHaveAccessibleDescription(
    expect.stringContaining('14 de 80 caracteres'),
  );
  expect(screen.getByLabelText('Texto')).toHaveAccessibleDescription(
    expect.stringContaining('43 de 1000 caracteres'),
  );
  expect(saveButton()).toBeDisabled();
});

test('el contador avisa cuánto sobra', async () => {
  await openNosotras();

  fireEvent.change(screen.getByLabelText('Rótulo'), { target: { value: 'a'.repeat(62) } });

  expect(screen.getByLabelText('Rótulo')).toHaveAccessibleDescription(
    expect.stringContaining('62 de 60 caracteres: sobran 2'),
  );
});

test('guardar envía la sección con el hash con el que se editó', async () => {
  const putBodies = await openNosotras();

  fireEvent.change(screen.getByLabelText('Título'), { target: { value: 'Quiénes somos' } });
  fireEvent.click(saveButton());

  expect(await screen.findByText(SAVED_MESSAGE)).toBeInTheDocument();
  expect(putBodies()).toEqual([{ hash: HASH, data: { ...NOSOTRAS, titulo: 'Quiénes somos' } }]);
});

test('un campo vacío no se envía y dice qué falta', async () => {
  const putBodies = await openNosotras();

  fireEvent.change(screen.getByLabelText('Texto'), { target: { value: '   ' } });
  fireEvent.click(saveButton());

  const texto = screen.getByLabelText('Texto');
  expect(await screen.findByText('Completá el texto de la sección.')).toBeVisible();
  expect(texto).toHaveAttribute('aria-invalid', 'true');
  expect(texto).toHaveFocus();
  expect(putBodies()).toEqual([]);
});
