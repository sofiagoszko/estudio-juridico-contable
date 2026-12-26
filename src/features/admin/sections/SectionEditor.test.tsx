import { type DatosSecciones, seccionSchemas } from '@shared/content/sections';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { useFormContext } from 'react-hook-form';
import type { RouteObject } from 'react-router';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { TextField } from '@/components/TextField';
import { ADMIN_PATH, adminSectionPath } from '@/config';
import { AdminHome } from '@/features/admin/home/AdminHome';
import { AdminLayout } from '@/features/admin/layout/AdminLayout';
import { SAVED_MESSAGE } from '@/features/admin/sections/SaveBar';
import { SectionEditor } from '@/features/admin/sections/SectionEditor';
import { defaultHandlers, mockApi, renderPanel } from '@/features/admin/test-helpers';

const SECTION_PATH = '/api/admin/content/seo';
const HASH = 'a'.repeat(64);
const NEW_HASH = 'b'.repeat(64);
const SEO: DatosSecciones['seo'] = {
  titulo: 'Estudio Integral',
  descripcion: 'Abogada y contadora en La Plata.',
  imagen: 'seo/portada.webp',
};
const CONFLICT_MESSAGE =
  'Otra persona guardó cambios en esta sección. Recargá la sección para ver la última versión.';

function SeoFields() {
  const {
    register,
    formState: { errors },
  } = useFormContext<DatosSecciones['seo']>();

  return (
    <>
      <TextField label="Título" {...register('titulo')} error={errors.titulo?.message} />
      <TextField
        label="Descripción"
        {...register('descripcion')}
        error={errors.descripcion?.message}
      />
    </>
  );
}

const routes: RouteObject[] = [
  {
    path: ADMIN_PATH,
    element: <AdminLayout />,
    children: [
      { index: true, element: <AdminHome /> },
      {
        path: adminSectionPath('seo'),
        element: (
          <SectionEditor seccion="seo" schema={seccionSchemas.seo} title="SEO">
            <SeoFields />
          </SectionEditor>
        ),
      },
    ],
  },
];

const jsonBody = (init?: RequestInit): unknown =>
  typeof init?.body === 'string' ? JSON.parse(init.body) : undefined;

interface SectionApi {
  get?: () => Response;
  put?: (body: unknown) => Response | Promise<Response>;
  updatedAt?: string | null;
}

async function openSeo({
  get = () => Response.json({ seccion: 'seo', data: SEO, hash: HASH }),
  put = () => Response.json({ hash: NEW_HASH }),
  updatedAt = '2026-01-01T00:00:00.000Z',
}: SectionApi = {}) {
  const fetchMock = mockApi({
    ...defaultHandlers(),
    '/api/admin/resumen': () =>
      Response.json({ secciones: [{ seccion: 'seo', updatedAt, updatedBy: null }] }),
    [SECTION_PATH]: (init) => {
      return init?.method === 'PUT' ? put(jsonBody(init)) : get();
    },
  });
  renderPanel(adminSectionPath('seo'), routes);
  const titulo = await screen.findByLabelText('Título');

  const putBodies = () =>
    fetchMock.mock.calls
      .filter(([, init]) => init?.method === 'PUT')
      .map(([url, init]) => [url, jsonBody(init)]);

  return { fetchMock, titulo, putBodies };
}

const saveButton = () => screen.getByRole('button', { name: 'Guardar' });
const cancelButton = () => screen.getByRole('button', { name: 'Cancelar' });
const sidebar = () => within(screen.getByRole('complementary', { name: 'Menú del panel' }));
const edit = (field: HTMLElement, value: string) => fireEvent.change(field, { target: { value } });

afterEach(() => {
  vi.restoreAllMocks();
});

test('carga la sección con su contenido; Guardar espera cambios y Cancelar está siempre disponible', async () => {
  const { titulo } = await openSeo();

  expect(titulo).toHaveValue(SEO.titulo);
  expect(screen.getByLabelText('Descripción')).toHaveValue(SEO.descripcion);
  expect(saveButton()).toBeDisabled();
  expect(cancelButton()).toBeEnabled();
  expect(screen.getByRole('status')).toBeEmptyDOMElement();
});

test('una sección que nunca se guardó se puede publicar sin cambiarla', async () => {
  const { putBodies } = await openSeo({ updatedAt: null });

  await waitFor(() => expect(saveButton()).toBeEnabled());
  fireEvent.click(saveButton());

  expect(await screen.findByText(SAVED_MESSAGE)).toBeInTheDocument();
  expect(putBodies()).toEqual([[SECTION_PATH, { hash: HASH, data: SEO }]]);
  expect(saveButton()).toBeDisabled();
});

test('el punto de la barra lateral aparece con cambios y desaparece al volver al original', async () => {
  const { titulo } = await openSeo();

  edit(titulo, 'Otro título');

  expect(
    await sidebar().findByRole('link', { name: 'SEO (con cambios sin guardar)' }),
  ).toBeInTheDocument();
  expect(saveButton()).toBeEnabled();

  edit(titulo, SEO.titulo);

  expect(await sidebar().findByRole('link', { name: 'SEO' })).toBeInTheDocument();
  expect(saveButton()).toBeDisabled();
});

test('"Cancelar" vuelve a lo publicado, saca el punto y lleva el foco al título', async () => {
  const { titulo, putBodies } = await openSeo();

  edit(titulo, 'Mi cambio');
  await sidebar().findByRole('link', { name: 'SEO (con cambios sin guardar)' });
  fireEvent.click(cancelButton());

  expect(await screen.findByLabelText('Título')).toHaveValue(SEO.titulo);
  expect(await sidebar().findByRole('link', { name: 'SEO' })).toBeInTheDocument();
  expect(saveButton()).toBeDisabled();
  expect(screen.getByRole('heading', { level: 1, name: 'SEO' })).toHaveFocus();
  expect(putBodies()).toEqual([]);
});

describe('guardar', () => {
  test('envía solo esta sección con su hash, avisa que se publicó y actualiza el resumen', async () => {
    let answer: (response: Response) => void = () => {};
    const { fetchMock, titulo, putBodies } = await openSeo({
      put: () =>
        new Promise((resolve) => {
          answer = resolve;
        }),
    });

    edit(titulo, 'Nuevo título');
    fireEvent.click(await screen.findByRole('button', { name: 'Guardar' }));

    const saving = await screen.findByRole('button', { name: 'Guardando…' });
    expect(saving).toBeDisabled();
    expect(putBodies()).toEqual([
      [SECTION_PATH, { hash: HASH, data: { ...SEO, titulo: 'Nuevo título' } }],
    ]);

    answer(Response.json({ hash: NEW_HASH }));

    expect(await screen.findByText(SAVED_MESSAGE)).toBeInTheDocument();
    await waitFor(() => expect(document.activeElement).toHaveTextContent(SAVED_MESSAGE));
    expect(saveButton()).toBeDisabled();
    expect(await sidebar().findByRole('link', { name: 'SEO' })).toBeInTheDocument();
    await waitFor(() =>
      expect(fetchMock.mock.calls.filter(([url]) => url === '/api/admin/resumen')).toHaveLength(2),
    );
  });

  describe('mientras el guardado está en curso', () => {
    async function saveSlowly() {
      let answer: (response: Response) => void = () => {};
      const api = await openSeo({
        put: () =>
          new Promise((resolve) => {
            answer = resolve;
          }),
      });
      edit(api.titulo, 'Enviado');
      fireEvent.click(await screen.findByRole('button', { name: 'Guardar' }));
      await waitFor(() => expect(api.putBodies()).toHaveLength(1));
      return { ...api, answer: () => answer(Response.json({ hash: NEW_HASH })) };
    }

    test('lo que se escribe no se pierde ni pierde el foco, y queda para guardar', async () => {
      const { titulo, putBodies, answer } = await saveSlowly();
      titulo.focus();
      edit(titulo, 'Escrito después');

      answer();

      await waitFor(() => expect(saveButton()).toBeEnabled());
      expect(titulo).toHaveValue('Escrito después');
      expect(titulo).toHaveFocus();
      expect(screen.queryByText(SAVED_MESSAGE)).not.toBeInTheDocument();
      expect(
        sidebar().getByRole('link', { name: 'SEO (con cambios sin guardar)' }),
      ).toBeInTheDocument();

      fireEvent.click(saveButton());
      await waitFor(() => expect(putBodies()).toHaveLength(2));
      expect(putBodies()[1]).toEqual([
        SECTION_PATH,
        { hash: NEW_HASH, data: { ...SEO, titulo: 'Escrito después' } },
      ]);
    });

    test('volver al valor anterior también cuenta como cambio', async () => {
      const { titulo, answer } = await saveSlowly();
      edit(titulo, SEO.titulo);

      answer();

      await waitFor(() => expect(saveButton()).toBeEnabled());
      expect(titulo).toHaveValue(SEO.titulo);
    });

    test('si se cancela, al terminar muestra lo que quedó publicado', async () => {
      const { titulo, answer } = await saveSlowly();
      fireEvent.click(cancelButton());
      expect(titulo).toHaveValue(SEO.titulo);

      answer();

      await waitFor(() => expect(titulo).toHaveValue('Enviado'));
      expect(saveButton()).toBeDisabled();
    });
  });

  test('el siguiente guardado usa el hash nuevo', async () => {
    const { titulo, putBodies } = await openSeo();

    edit(titulo, 'Primero');
    fireEvent.click(await screen.findByRole('button', { name: 'Guardar' }));
    await screen.findByText(SAVED_MESSAGE);
    edit(titulo, 'Segundo');
    fireEvent.click(await screen.findByRole('button', { name: 'Guardar' }));

    await waitFor(() => expect(putBodies()).toHaveLength(2));
    expect(putBodies()[1]).toEqual([
      SECTION_PATH,
      { hash: NEW_HASH, data: { ...SEO, titulo: 'Segundo' } },
    ]);
  });

  test('si el formulario tiene errores, los marca y no envía nada', async () => {
    const { titulo, putBodies } = await openSeo();

    edit(titulo, '   ');
    fireEvent.click(await screen.findByRole('button', { name: 'Guardar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Hay datos que corregir. Revisá los campos marcados.',
    );
    expect(titulo).toHaveAttribute('aria-invalid', 'true');
    expect(titulo).toHaveAccessibleDescription('Completá el título para buscadores.');
    expect(titulo).toHaveFocus();
    expect(putBodies()).toEqual([]);
  });

  test('un 400 marca cada campo con el mensaje del Worker y lista el resto', async () => {
    const { titulo } = await openSeo({
      put: () =>
        Response.json(
          {
            error: {
              code: 'bad_request',
              message: 'Hay datos que corregir. Revisá los campos marcados.',
              fields: [
                { path: 'data.titulo', message: 'Acortá el título para buscadores.' },
                { path: 'hash', message: 'Falta indicar sobre qué versión se editó.' },
              ],
            },
          },
          { status: 400 },
        ),
    });

    edit(titulo, 'Nuevo título');
    fireEvent.click(await screen.findByRole('button', { name: 'Guardar' }));

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Falta indicar sobre qué versión se editó.');
    expect(titulo).toHaveAttribute('aria-invalid', 'true');
    expect(titulo).toHaveAccessibleDescription('Acortá el título para buscadores.');
    expect(titulo).toHaveFocus();
  });

  test('un 409 avisa del conflicto y "Recargar sección" trae los datos nuevos', async () => {
    let version = 0;
    const { titulo } = await openSeo({
      get: () => {
        version += 1;
        const data = version === 1 ? SEO : { ...SEO, titulo: 'Lo que guardó la otra persona' };
        return Response.json({ seccion: 'seo', data, hash: version === 1 ? HASH : NEW_HASH });
      },
      put: () =>
        Response.json({ error: { code: 'conflict', message: CONFLICT_MESSAGE } }, { status: 409 }),
    });

    edit(titulo, 'Mi cambio');
    fireEvent.click(await screen.findByRole('button', { name: 'Guardar' }));

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(CONFLICT_MESSAGE);
    await waitFor(() => expect(alert.parentElement).toHaveFocus());

    fireEvent.click(within(alert).getByRole('button', { name: 'Recargar sección' }));

    expect(await screen.findByDisplayValue('Lo que guardó la otra persona')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(saveButton()).toBeDisabled();
    expect(sidebar().getByRole('link', { name: 'SEO' })).toBeInTheDocument();
  });

  test('con la sesión vencida, ofrece volver a entrar sin perder lo escrito', async () => {
    const { titulo } = await openSeo({ put: () => new Response(null, { status: 302 }) });

    edit(titulo, 'Mi cambio');
    fireEvent.click(await screen.findByRole('button', { name: 'Guardar' }));

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Tu sesión venció');
    expect(within(alert).getByRole('link', { name: /Volver a entrar/ })).toHaveAttribute(
      'target',
      '_blank',
    );
    expect(titulo).toHaveValue('Mi cambio');
    expect(saveButton()).toBeEnabled();
  });
});

describe('salir con cambios sin guardar', () => {
  async function tryToLeave() {
    const api = await openSeo();
    edit(api.titulo, 'Mi cambio');
    await sidebar().findByRole('link', { name: 'SEO (con cambios sin guardar)' });

    fireEvent.click(sidebar().getByRole('link', { name: 'Inicio del panel' }));

    const dialog = await screen.findByRole('dialog', { name: 'Tenés cambios sin guardar' });
    return { ...api, dialog: within(dialog) };
  }

  test('"Seguir editando" se queda en la sección con lo escrito', async () => {
    const { titulo, dialog } = await tryToLeave();
    const stay = dialog.getByRole('button', { name: 'Seguir editando' });
    expect(stay).toHaveFocus();

    fireEvent.click(stay);

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'SEO' })).toBeInTheDocument();
    expect(titulo).toHaveValue('Mi cambio');
  });

  test('Escape también se queda en la sección', async () => {
    await tryToLeave();

    fireEvent.keyDown(document, { key: 'Escape' });

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'SEO' })).toBeInTheDocument();
  });

  test('"Descartar" sale sin guardar y saca el punto', async () => {
    const { dialog, putBodies } = await tryToLeave();

    fireEvent.click(dialog.getByRole('button', { name: 'Descartar' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Hola, Laura' }),
    ).toBeInTheDocument();
    expect(putBodies()).toEqual([]);
    expect(sidebar().getByRole('link', { name: 'SEO' })).toBeInTheDocument();
  });

  test('"Guardar" guarda y después sale', async () => {
    const { dialog, putBodies } = await tryToLeave();

    fireEvent.click(dialog.getByRole('button', { name: 'Guardar' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Hola, Laura' }),
    ).toBeInTheDocument();
    expect(putBodies()).toEqual([
      [SECTION_PATH, { hash: HASH, data: { ...SEO, titulo: 'Mi cambio' } }],
    ]);
  });

  test('si "Guardar" falla, se queda en la sección y muestra el error', async () => {
    const api = await openSeo({
      put: () =>
        Response.json(
          { error: { code: 'internal_error', message: 'Tuvimos un problema.' } },
          { status: 500 },
        ),
    });
    edit(api.titulo, 'Mi cambio');
    await sidebar().findByRole('link', { name: 'SEO (con cambios sin guardar)' });
    fireEvent.click(sidebar().getByRole('link', { name: 'Inicio del panel' }));
    const dialog = await screen.findByRole('dialog');

    fireEvent.click(within(dialog).getByRole('button', { name: 'Guardar' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('Tuvimos un problema.');
    expect(screen.getByRole('heading', { level: 1, name: 'SEO' })).toBeInTheDocument();
    await waitFor(() => expect(alert.parentElement).toHaveFocus());
  });

  test('el navegador avisa antes de cerrar o recargar solo si hay cambios', async () => {
    const { titulo } = await openSeo();
    const unload = () => {
      const event = new Event('beforeunload', { cancelable: true });
      window.dispatchEvent(event);
      return event.defaultPrevented;
    };

    expect(unload()).toBe(false);
    edit(titulo, 'Mi cambio');
    await sidebar().findByRole('link', { name: 'SEO (con cambios sin guardar)' });

    expect(unload()).toBe(true);
  });
});

test('si la sección no carga, lo dice y "Reintentar" la vuelve a pedir', async () => {
  let attempts = 0;
  mockApi({
    ...defaultHandlers(),
    [SECTION_PATH]: () => {
      attempts += 1;
      return attempts === 1
        ? Response.json(
            { error: { code: 'internal_error', message: 'Tuvimos un problema.' } },
            { status: 500 },
          )
        : Response.json({ seccion: 'seo', data: SEO, hash: HASH });
    },
  });
  renderPanel(adminSectionPath('seo'), routes);

  expect(await screen.findByRole('alert')).toHaveTextContent('Tuvimos un problema.');
  fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));

  expect(await screen.findByLabelText('Título')).toHaveValue(SEO.titulo);
});
