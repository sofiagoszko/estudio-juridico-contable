import type { TextoConFormato } from '@shared/content/rich-text';
import { act, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { adminSectionPath } from '@/config';
import { SAVED_MESSAGE } from '@/features/admin/sections/SaveBar';
import {
  type ApiHandlers,
  defaultHandlers,
  mockApi,
  renderPanel,
} from '@/features/admin/test-helpers';

const SECTION_PATH = '/api/admin/content/privacidad';
const HASH = 'a'.repeat(64);
const TEXTO: TextoConFormato = {
  type: 'doc',
  content: [
    { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Marco legal' }] },
    {
      type: 'paragraph',
      content: [
        { type: 'text', text: 'Tus datos se tratan según la Ley 25.326. Controla la ' },
        {
          type: 'text',
          text: 'AAIP',
          marks: [{ type: 'link', attrs: { href: 'https://www.argentina.gob.ar/aaip' } }],
        },
      ],
    },
  ],
};

const jsonBody = (init?: RequestInit): unknown =>
  typeof init?.body === 'string' ? JSON.parse(init.body) : undefined;

async function openPrivacidad(handlers: ApiHandlers = {}) {
  const fetchMock = mockApi({
    ...defaultHandlers(),
    [SECTION_PATH]: (init) =>
      init?.method === 'PUT'
        ? Response.json({ hash: 'b'.repeat(64) })
        : Response.json({ seccion: 'privacidad', data: { texto: TEXTO }, hash: HASH }),
    ...handlers,
  });
  renderPanel(adminSectionPath('privacidad'));
  const editor = await screen.findByRole('textbox', { name: 'Política de privacidad' });

  return {
    editor,
    putBodies: () =>
      fetchMock.mock.calls
        .filter(([, init]) => init?.method === 'PUT')
        .map(([, init]) => jsonBody(init)),
  };
}

const toolbar = () =>
  within(screen.getByRole('group', { name: 'Formato de política de privacidad' }));
const saveButton = () => screen.getByRole('button', { name: 'Guardar' });

afterEach(() => {
  vi.restoreAllMocks();
});

test('muestra el texto guardado con su formato y el contador', async () => {
  const { editor } = await openPrivacidad();

  expect(within(editor).getByRole('heading', { level: 2, name: 'Marco legal' })).toBeVisible();
  expect(editor).toHaveTextContent('Tus datos se tratan según la Ley 25.326.');
  expect(editor).toHaveAccessibleDescription(expect.stringContaining('de 30000 caracteres'));
  expect(toolbar().getByRole('button', { name: 'Título' })).toHaveAttribute('aria-pressed', 'true');
  expect(saveButton()).toBeDisabled();
});

test('el aviso legal se edita igual y se guarda en su propia sección', async () => {
  const fetchMock = mockApi({
    ...defaultHandlers(),
    '/api/admin/content/aviso-legal': (init) =>
      init?.method === 'PUT'
        ? Response.json({ hash: 'b'.repeat(64) })
        : Response.json({ seccion: 'aviso-legal', data: { texto: TEXTO }, hash: HASH }),
  });
  renderPanel(adminSectionPath('aviso-legal'));

  expect(await screen.findByRole('textbox', { name: 'Aviso legal' })).toHaveTextContent(
    'Marco legal',
  );
  const formato = within(screen.getByRole('group', { name: 'Formato de aviso legal' }));
  fireEvent.click(formato.getByRole('button', { name: 'Lista' }));
  fireEvent.click(saveButton());

  expect(await screen.findByText(SAVED_MESSAGE)).toBeInTheDocument();
  expect(
    fetchMock.mock.calls.filter(([, init]) => init?.method === 'PUT').map(([url]) => url),
  ).toEqual(['/api/admin/content/aviso-legal']);
});

test('un botón de formato cambia el texto y guardar envía el documento', async () => {
  const { editor, putBodies } = await openPrivacidad();

  fireEvent.click(toolbar().getByRole('button', { name: 'Lista' }));

  expect(within(editor).getByRole('list')).toBeVisible();
  expect(saveButton()).toBeEnabled();

  fireEvent.click(saveButton());

  expect(await screen.findByText(SAVED_MESSAGE)).toBeInTheDocument();
  expect(putBodies()).toEqual([
    {
      hash: HASH,
      data: {
        texto: {
          type: 'doc',
          content: [
            {
              type: 'bulletList',
              content: [
                {
                  type: 'listItem',
                  content: [
                    { type: 'paragraph', content: [{ type: 'text', text: 'Marco legal' }] },
                  ],
                },
              ],
            },
            TEXTO.content[1],
          ],
        },
      },
    },
  ]);
});

test('"Deshacer" vuelve atrás el cambio y la sección queda sin cambios', async () => {
  const { editor } = await openPrivacidad();
  const deshacer = toolbar().getByRole('button', { name: 'Deshacer' });

  expect(deshacer).toBeDisabled();
  expect(toolbar().getByRole('button', { name: 'Rehacer' })).toBeDisabled();
  expect(toolbar().getByRole('button', { name: 'Quitar enlace' })).toBeDisabled();

  fireEvent.click(toolbar().getByRole('button', { name: 'Lista numerada' }));
  expect(within(editor).getByRole('list')).toBeVisible();
  fireEvent.click(deshacer);

  expect(within(editor).queryByRole('list')).toBeNull();
  expect(toolbar().getByRole('button', { name: 'Rehacer' })).toBeEnabled();
  expect(saveButton()).toBeDisabled();
});

test('"Borrar formato" convierte el título en un párrafo', async () => {
  const { editor } = await openPrivacidad();

  fireEvent.click(toolbar().getByRole('button', { name: 'Borrar formato' }));

  expect(within(editor).queryByRole('heading')).toBeNull();
  expect(editor).toHaveTextContent('Marco legal');
  expect(toolbar().getByRole('button', { name: 'Título' })).toHaveAttribute(
    'aria-pressed',
    'false',
  );
  expect(saveButton()).toBeEnabled();
});

const AAIP = 'https://www.argentina.gob.ar/aaip';
const preview = () => screen.queryByRole('link', { name: `${AAIP} (se abre en otra pestaña)` });

test('al pasar el mouse por un enlace se ve a dónde lleva y se puede abrir', async () => {
  const { editor } = await openPrivacidad();
  const enlace = within(editor).getByRole('link', { name: 'AAIP' });

  expect(preview()).toBeNull();
  fireEvent.mouseOver(enlace);

  expect(preview()).toHaveAttribute('href', AAIP);
  expect(preview()).toHaveAttribute('target', '_blank');

  vi.useFakeTimers();
  fireEvent.mouseOut(enlace);
  act(() => {
    vi.runAllTimers();
  });
  vi.useRealTimers();

  expect(preview()).toBeNull();
});

test('con el cursor en un enlace se ve a dónde lleva, también sin mouse', async () => {
  const { editor } = await openPrivacidad();
  const enlace = within(editor).getByRole('link', { name: 'AAIP' });

  editor.focus();
  const textNode = enlace.firstChild;
  if (!textNode) throw new Error('Falta el texto del enlace');
  document.getSelection()?.collapse(textNode, 2);
  fireEvent(document, new Event('selectionchange'));

  expect(
    await screen.findByRole('link', { name: `${AAIP} (se abre en otra pestaña)` }),
  ).toBeVisible();
  expect(toolbar().getByRole('button', { name: 'Enlace' })).toHaveAttribute('aria-pressed', 'true');
  expect(toolbar().getByRole('button', { name: 'Quitar enlace' })).toBeEnabled();
});

test('"Cancelar" vuelve el editor a lo publicado', async () => {
  const { editor, putBodies } = await openPrivacidad();

  fireEvent.click(toolbar().getByRole('button', { name: 'Lista' }));
  expect(within(editor).getByRole('list')).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));

  expect(
    await within(editor).findByRole('heading', { level: 2, name: 'Marco legal' }),
  ).toBeVisible();
  expect(within(editor).queryByRole('list')).toBeNull();
  expect(saveButton()).toBeDisabled();
  expect(putBodies()).toEqual([]);
});

test('un 400 muestra el error en el editor y le lleva el foco', async () => {
  const { editor } = await openPrivacidad({
    [SECTION_PATH]: (init) =>
      init?.method === 'PUT'
        ? Response.json(
            {
              error: {
                code: 'bad_request',
                message: 'Hay datos que corregir. Revisá los campos marcados.',
                fields: [{ path: 'data.texto', message: 'El texto es demasiado largo.' }],
              },
            },
            { status: 400 },
          )
        : Response.json({ seccion: 'privacidad', data: { texto: TEXTO }, hash: HASH }),
  });

  fireEvent.click(toolbar().getByRole('button', { name: 'Lista numerada' }));
  fireEvent.click(saveButton());

  expect(await screen.findByText('El texto es demasiado largo.')).toBeVisible();
  expect(editor).toHaveAttribute('aria-invalid', 'true');
  expect(editor).toHaveAccessibleDescription(
    expect.stringContaining('El texto es demasiado largo.'),
  );
  expect(editor).toHaveFocus();
});

test('el diálogo de enlace rechaza direcciones peligrosas sin guardar la sección', async () => {
  const { putBodies } = await openPrivacidad();

  fireEvent.click(toolbar().getByRole('button', { name: 'Enlace' }));
  const dialog = within(await screen.findByRole('dialog', { name: 'Agregar un enlace' }));
  fireEvent.change(dialog.getByLabelText('Dirección'), {
    target: { value: 'javascript:alert(1)' },
  });
  fireEvent.click(dialog.getByRole('button', { name: 'Agregar enlace' }));

  expect(
    await dialog.findByText(
      'Esa dirección no sirve. Escribí una que empiece con https:// o un mail, por ejemplo nombre@correo.com.',
    ),
  ).toBeVisible();
  expect(dialog.getByLabelText('Dirección')).toHaveAttribute('aria-invalid', 'true');
  expect(putBodies()).toEqual([]);

  fireEvent.change(dialog.getByLabelText('Dirección'), {
    target: { value: 'nombre@correo.com' },
  });
  fireEvent.click(dialog.getByRole('button', { name: 'Agregar enlace' }));

  expect(screen.queryByRole('dialog')).toBeNull();
  expect(putBodies()).toEqual([]);
});
