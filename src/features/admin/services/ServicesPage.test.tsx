import ejemplo from '@shared/content/ejemplo.json';
import { contentSchema, type Servicio } from '@shared/content/schema';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { SAVED_MESSAGE } from '@/features/admin/sections/SaveBar';
import {
  type ApiHandlers,
  defaultHandlers,
  mockApi,
  renderPanel,
} from '@/features/admin/test-helpers';

const { areas, profesionales } = contentSchema.parse(ejemplo);
const HASH = 'a'.repeat(64);
const NEW_HASH = 'b'.repeat(64);
const JURIDICOS = '/api/admin/content/servicios-juridicos';
const CONTABLES = '/api/admin/content/servicios-contables';
const LIST_PATH = '/admin/servicios-juridicos';
const LABORAL_PATH = `${LIST_PATH}/juridica-laboral`;

const jsonBody = (init?: RequestInit): unknown =>
  typeof init?.body === 'string' ? JSON.parse(init.body) : undefined;

function sectionHandler(seccion: string, data: unknown) {
  return (init?: RequestInit) =>
    init?.method === 'PUT'
      ? Response.json({ hash: NEW_HASH })
      : Response.json({ seccion, data, hash: HASH });
}

async function openServices(path = LIST_PATH, overrides: ApiHandlers = {}) {
  const fetchMock = mockApi({
    ...defaultHandlers(),
    [JURIDICOS]: sectionHandler('servicios-juridicos', areas.juridica),
    [CONTABLES]: sectionHandler('servicios-contables', areas.contable),
    '/api/admin/content/profesionales': () =>
      Response.json({ seccion: 'profesionales', data: profesionales, hash: HASH }),
    ...overrides,
  });
  const { router } = renderPanel(path);
  await screen.findByRole('button', { name: 'Guardar' });

  const puts = () =>
    fetchMock.mock.calls
      .filter(([, init]) => init?.method === 'PUT')
      .map(([url, init]) => ({ url, body: jsonBody(init) }));
  const pathname = () => router.state.location.pathname;

  return { fetchMock, puts, pathname };
}

const names = () => screen.getAllByRole('rowheader').map((header) => header.textContent);
const row = (name: string) => {
  const header = screen.getByRole('rowheader', { name: new RegExp(`^${name}`) });
  const tableRow = header.closest('tr');
  if (!tableRow) throw new Error(`No hay fila para ${name}`);
  return within(tableRow);
};
const edit = (field: HTMLElement, value: string) => fireEvent.change(field, { target: { value } });
const saveButton = () => screen.getByRole('button', { name: 'Guardar' });
const backToList = () =>
  fireEvent.click(screen.getByRole('link', { name: 'Volver a la lista de servicios' }));
const openService = async (name: string) => {
  fireEvent.click(row(name).getByRole('link', { name: `Editar ${name}` }));
  return screen.findByRole('heading', { level: 2, name: `Editar «${name}»` });
};
const withMessage = (servicio: Servicio) => ({ ...servicio, mensajeWhatsapp: '' });
const expectLink = (link: string) =>
  waitFor(() =>
    expect(screen.getByLabelText('Título')).toHaveAccessibleDescription(
      expect.stringContaining(`Enlace a este servicio: ${link}.`),
    ),
  );

afterEach(() => {
  vi.restoreAllMocks();
});

describe('lista', () => {
  test('muestra el área y una fila por servicio, y recién cargada no hay nada para guardar', async () => {
    await openServices();

    expect(screen.getByLabelText('Título del área')).toHaveValue(areas.juridica.titulo);
    expect(screen.queryByLabelText('Nota sobre el abono')).not.toBeInTheDocument();
    expect(screen.getByRole('table')).toBeInTheDocument();
    expect(screen.getAllByRole('columnheader').map((header) => header.textContent)).toEqual([
      'Servicio',
      'Enlace',
      'Acciones',
    ]);
    expect(names()).toEqual(['Familia y sucesiones', 'Laboral', 'Siniestros', 'Otros servicios']);
    expect(row('Laboral').getByText('/#s-juridica-laboral')).toBeInTheDocument();
    expect(saveButton()).toBeDisabled();
  });

  test('Servicios contables también tiene la nota sobre el abono', async () => {
    await openServices('/admin/servicios-contables');

    expect(screen.getByLabelText('Nota sobre el abono')).toHaveValue(areas.contable.notaAbono);
    expect(names()).toHaveLength(6);
  });

  test('las acciones son solo ícono: el nombre con el servicio queda para lectores de pantalla', async () => {
    await openServices();
    const laboral = row('Laboral');

    for (const action of ['Editar', 'Subir', 'Bajar', 'Eliminar']) {
      const control = laboral.getByRole(action === 'Editar' ? 'link' : 'button', {
        name: `${action} Laboral`,
      });
      expect(within(control).getByText(`${action} Laboral`)).toHaveClass('sr-only');
    }
  });

  test('el tooltip aparece al pasar el mouse, se va al sacarlo y Escape lo cierra', async () => {
    await openServices();
    const subir = row('Laboral').getByRole('button', { name: 'Subir Laboral' });

    subir.focus();
    expect(row('Laboral').queryByText('Subir')).not.toBeInTheDocument();

    fireEvent.mouseEnter(subir);
    expect(row('Laboral').getByText('Subir')).toBeInTheDocument();

    fireEvent.mouseLeave(subir);
    expect(row('Laboral').queryByText('Subir')).not.toBeInTheDocument();

    fireEvent.mouseEnter(subir);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(row('Laboral').queryByText('Subir')).not.toBeInTheDocument();
    expect(subir).toHaveFocus();
  });
});

describe('página de un servicio', () => {
  test('"Editar" lleva a la página del servicio, con el foco en su título', async () => {
    const { pathname } = await openServices();

    const heading = await openService('Laboral');

    expect(pathname()).toBe(LABORAL_PATH);
    await waitFor(() => expect(heading).toHaveFocus());
    expect(screen.getByLabelText('Título')).toHaveValue('Laboral');
    await expectLink('/#s-juridica-laboral');
  });

  test('sin cambios, "Cancelar" vuelve a la lista', async () => {
    const { pathname } = await openServices(LABORAL_PATH);
    const cancelar = screen.getByRole('button', { name: 'Cancelar' });

    expect(cancelar).toBeEnabled();
    fireEvent.click(cancelar);

    await waitFor(() => expect(pathname()).toBe(LIST_PATH));
    expect(await screen.findByLabelText('Título del área')).toBeInTheDocument();
  });

  test('al volver por el enlace, el foco va al "Editar" de ese servicio', async () => {
    await openServices(LABORAL_PATH);

    backToList();

    const editar = await screen.findByRole('link', { name: 'Editar Laboral' });
    await waitFor(() => expect(editar).toHaveFocus());
  });

  test('un id que no existe muestra "No encontramos ese servicio"', async () => {
    await openServices(`${LIST_PATH}/juridica-nombre-viejo`);

    expect(
      screen.getByRole('heading', { level: 2, name: 'No encontramos ese servicio' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Volver a la lista de servicios' })).toHaveAttribute(
      'href',
      LIST_PATH,
    );
  });

  test('editar el título cambia el enlace pero no la dirección', async () => {
    const { pathname } = await openServices(LABORAL_PATH);

    edit(screen.getByLabelText('Título'), 'Derecho laboral');

    await expectLink('/#s-juridica-derecho-laboral');
    expect(pathname()).toBe(LABORAL_PATH);
  });

  test('si el id ya existe, le agrega un sufijo', async () => {
    await openServices(LABORAL_PATH);

    edit(screen.getByLabelText('Título'), 'Siniestros');

    await expectLink('/#s-juridica-siniestros-2');
  });

  test('"Guardar" publica en un solo paso, con el servicio editado', async () => {
    const { puts } = await openServices(LABORAL_PATH);

    edit(screen.getByLabelText('Resumen para el menú'), 'Despidos y reclamos');
    fireEvent.click(saveButton());

    expect(await screen.findByText(SAVED_MESSAGE)).toBeInTheDocument();
    const [familia, laboral, ...resto] = areas.juridica.servicios.map(withMessage);
    expect(puts()).toEqual([
      {
        url: JURIDICOS,
        body: {
          hash: HASH,
          data: {
            ...areas.juridica,
            servicios: [familia, { ...laboral, resumenMenu: 'Despidos y reclamos' }, ...resto],
          },
        },
      },
    ]);
  });

  test('después de guardar, la dirección pasa al id nuevo sin diálogo y el foco sigue en el aviso', async () => {
    const { pathname } = await openServices(LABORAL_PATH);

    edit(screen.getByLabelText('Título'), 'Derecho laboral');
    fireEvent.click(saveButton());

    await waitFor(() => expect(pathname()).toBe(`${LIST_PATH}/juridica-derecho-laboral`));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Título')).toHaveValue('Derecho laboral');
    await waitFor(() => expect(document.activeElement).toHaveTextContent(SAVED_MESSAGE));
  });

  describe('contadores', () => {
    test('el resumen cuenta hasta 45 y la descripción hasta 160, y avisan cuánto sobra', async () => {
      await openServices(LABORAL_PATH);
      const resumen = screen.getByLabelText('Resumen para el menú');

      expect(resumen).toHaveAccessibleDescription(expect.stringContaining('35 de 45 caracteres'));
      expect(screen.getByLabelText('Descripción')).toHaveAccessibleDescription(
        expect.stringContaining('de 160 caracteres'),
      );

      edit(resumen, 'x'.repeat(48));

      expect(await screen.findByText('48 de 45 caracteres: sobran 3')).toBeInTheDocument();
    });

    test('cuentan igual que la validación: un emoji ocupa 1', async () => {
      await openServices(LABORAL_PATH);

      edit(screen.getByLabelText('Resumen para el menú'), 'Hola 👋');

      expect(await screen.findByText('6 de 45 caracteres')).toBeInTheDocument();
    });
  });

  describe('mensaje de WhatsApp', () => {
    const testLink = () =>
      new URL(screen.getByRole('link', { name: /^Probar enlace/ }).getAttribute('href') ?? '');

    test('vacío, muestra y usa el mensaje por defecto', async () => {
      await openServices(LABORAL_PATH);
      const mensaje = await waitFor(() => {
        const field = screen.getByLabelText('Mensaje de WhatsApp');
        expect(field).toHaveAttribute(
          'placeholder',
          'Hola Laura, quiero hacer una consulta sobre laboral.',
        );
        return field;
      });

      expect(mensaje).toHaveValue('');
      expect(mensaje).toHaveAccessibleDescription(
        expect.stringContaining('Si lo dejás vacío, se usa este mensaje'),
      );
      expect(testLink().searchParams.get('text')).toBe(
        'Hola Laura, quiero hacer una consulta sobre laboral.',
      );
      expect(screen.getByRole('link', { name: /^Probar enlace/ })).toHaveAttribute(
        'target',
        '_blank',
      );
    });

    test('con un mensaje propio se usa ese, y "Usar el mensaje por defecto" lo vacía', async () => {
      await openServices(LABORAL_PATH);
      const mensaje = screen.getByLabelText('Mensaje de WhatsApp');
      await screen.findByRole('link', { name: /^Probar enlace/ });

      edit(mensaje, 'Hola, me despidieron.');

      await waitFor(() =>
        expect(testLink().searchParams.get('text')).toBe('Hola, me despidieron.'),
      );

      fireEvent.click(screen.getByRole('button', { name: 'Usar el mensaje por defecto' }));

      expect(mensaje).toHaveValue('');
      await waitFor(() =>
        expect(testLink().searchParams.get('text')).toBe(
          'Hola Laura, quiero hacer una consulta sobre laboral.',
        ),
      );
    });
  });
});

describe('agregar', () => {
  test('suma un servicio y abre su página; al volver, está al final de la lista', async () => {
    const { pathname } = await openServices();

    fireEvent.click(screen.getByRole('button', { name: 'Agregar servicio' }));

    const heading = await screen.findByRole('heading', {
      level: 2,
      name: 'Editar «Servicio sin título»',
    });
    expect(pathname()).toBe(`${LIST_PATH}/juridica-servicio`);
    await waitFor(() => expect(heading).toHaveFocus());

    edit(screen.getByLabelText('Título'), 'Derecho del consumidor');
    await expectLink('/#s-juridica-derecho-del-consumidor');

    backToList();

    await waitFor(() => expect(names()).toHaveLength(5));
    expect(names()[4]).toBe('Derecho del consumidor');
  });

  test('"Cancelar" descarta el servicio nuevo y vuelve a la lista', async () => {
    const { pathname, puts } = await openServices();

    fireEvent.click(screen.getByRole('button', { name: 'Agregar servicio' }));
    edit(await screen.findByLabelText('Título'), 'Derecho del consumidor');
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));

    await waitFor(() => expect(pathname()).toBe(LIST_PATH));
    expect(await screen.findByLabelText('Título del área')).toBeInTheDocument();
    expect(names()).toHaveLength(4);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(saveButton()).toBeDisabled();
    expect(puts()).toEqual([]);
  });

  test('con 20 servicios no deja agregar más y explica por qué', async () => {
    const veinte: Servicio[] = Array.from({ length: 20 }, (_, index) => ({
      id: `juridica-servicio-${index + 1}`,
      titulo: `Servicio ${index + 1}`,
      resumenMenu: 'Resumen',
      descripcion: 'Descripción',
    }));
    await openServices(LIST_PATH, {
      [JURIDICOS]: sectionHandler('servicios-juridicos', { ...areas.juridica, servicios: veinte }),
    });

    expect(screen.getByRole('button', { name: 'Agregar servicio' })).toBeDisabled();
    expect(screen.getByText(/Ya hay 20 servicios, el máximo por área/)).toBeInTheDocument();
  });
});

describe('eliminar', () => {
  test('pide confirmación y "Cancelar" no elimina nada', async () => {
    await openServices();
    const eliminar = row('Laboral').getByRole('button', { name: 'Eliminar Laboral' });

    eliminar.focus();
    fireEvent.click(eliminar);
    const dialog = within(await screen.findByRole('dialog', { name: '¿Eliminar «Laboral»?' }));
    fireEvent.click(dialog.getByRole('button', { name: 'Cancelar' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(names()).toHaveLength(4);
    expect(eliminar).toHaveFocus();
  });

  test('al confirmar, lo elimina, lo anuncia y se guarda sin él', async () => {
    const { puts } = await openServices();

    fireEvent.click(row('Laboral').getByRole('button', { name: 'Eliminar Laboral' }));
    const dialog = within(await screen.findByRole('dialog'));
    fireEvent.click(dialog.getByRole('button', { name: 'Eliminar' }));

    await waitFor(() => expect(names()).toHaveLength(3));
    expect(screen.getByText('Se eliminó «Laboral».')).toBeInTheDocument();
    await waitFor(() =>
      expect(row('Siniestros').getByRole('button', { name: 'Eliminar Siniestros' })).toHaveFocus(),
    );

    fireEvent.click(saveButton());

    await waitFor(() => expect(puts()).toHaveLength(1));
    expect(puts()).toEqual([
      {
        url: JURIDICOS,
        body: {
          hash: HASH,
          data: {
            ...areas.juridica,
            servicios: areas.juridica.servicios
              .filter(({ id }) => id !== 'juridica-laboral')
              .map(withMessage),
          },
        },
      },
    ]);
  });

  test('si queda un solo servicio, no se puede eliminar', async () => {
    await openServices(LIST_PATH, {
      [JURIDICOS]: sectionHandler('servicios-juridicos', {
        ...areas.juridica,
        servicios: areas.juridica.servicios.slice(0, 1),
      }),
    });

    expect(screen.getByRole('button', { name: 'Eliminar Familia y sucesiones' })).toBeDisabled();
    expect(screen.getByText(/el único no se puede eliminar/)).toBeInTheDocument();
  });
});

describe('reordenar', () => {
  test('"Bajar" mueve el servicio, lo anuncia y el foco lo acompaña', async () => {
    await openServices();

    expect(row('Familia y sucesiones').getByRole('button', { name: /^Subir/ })).toBeDisabled();

    fireEvent.click(row('Familia y sucesiones').getByRole('button', { name: /^Bajar/ }));

    await waitFor(() =>
      expect(names()).toEqual(['Laboral', 'Familia y sucesiones', 'Siniestros', 'Otros servicios']),
    );
    expect(
      screen.getByText('«Familia y sucesiones» quedó en la posición 2 de 4.'),
    ).toBeInTheDocument();
    await waitFor(() =>
      expect(
        row('Familia y sucesiones').getByRole('button', { name: 'Bajar Familia y sucesiones' }),
      ).toHaveFocus(),
    );
  });

  test('al llegar al final, el foco pasa a "Subir" porque "Bajar" queda deshabilitado', async () => {
    await openServices();

    fireEvent.click(row('Siniestros').getByRole('button', { name: /^Bajar/ }));

    await waitFor(() =>
      expect(row('Siniestros').getByRole('button', { name: 'Subir Siniestros' })).toHaveFocus(),
    );
    expect(row('Siniestros').getByRole('button', { name: 'Bajar Siniestros' })).toBeDisabled();
  });
});

test('lo editado en un servicio y el orden de la lista se guardan juntos', async () => {
  const { puts } = await openServices(LABORAL_PATH);

  edit(screen.getByLabelText('Título'), 'Derecho laboral');
  backToList();
  fireEvent.click(await screen.findByRole('button', { name: 'Subir Derecho laboral' }));
  fireEvent.click(saveButton());

  await waitFor(() => expect(puts()).toHaveLength(1));
  const [familia, laboral, ...resto] = areas.juridica.servicios.map(withMessage);
  expect(puts()).toEqual([
    {
      url: JURIDICOS,
      body: {
        hash: HASH,
        data: {
          ...areas.juridica,
          servicios: [
            { ...laboral, id: 'juridica-derecho-laboral', titulo: 'Derecho laboral' },
            familia,
            ...resto,
          ],
        },
      },
    },
  ]);
});

test('con un error en otro servicio, lo nombra, enlaza a él y marca su fila', async () => {
  const { puts } = await openServices(LABORAL_PATH);

  edit(screen.getByLabelText('Resumen para el menú'), '   ');
  backToList();
  await openService('Siniestros');
  fireEvent.click(saveButton());

  const notice = await screen.findByText('«Laboral» tiene datos que corregir.');
  await waitFor(() => expect(notice.closest('[role="alert"]')).toHaveFocus());
  expect(puts()).toEqual([]);

  fireEvent.click(screen.getByRole('link', { name: 'Corregir «Laboral»' }));

  const resumen = await screen.findByLabelText('Resumen para el menú');
  expect(screen.getByRole('heading', { level: 2, name: 'Editar «Laboral»' })).toBeInTheDocument();
  expect(resumen).toHaveAttribute('aria-invalid', 'true');

  backToList();

  expect(
    await screen.findByRole('rowheader', { name: 'Laboral Tiene datos que corregir' }),
  ).toBeInTheDocument();
});

describe('cambios sin guardar', () => {
  test('ir de la lista a un servicio y volver no abre el diálogo', async () => {
    await openServices();

    edit(screen.getByLabelText('Título del área'), 'Servicios legales');
    await openService('Laboral');
    edit(screen.getByLabelText('Título'), 'Derecho laboral');
    backToList();

    expect(await screen.findByLabelText('Título del área')).toHaveValue('Servicios legales');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(names()[1]).toBe('Derecho laboral');
    expect(saveButton()).toBeEnabled();
  });

  test('salir del área desde un servicio sí abre el diálogo', async () => {
    await openServices(LABORAL_PATH);

    edit(screen.getByLabelText('Título'), 'Derecho laboral');
    const sidebar = within(screen.getByRole('complementary', { name: 'Menú del panel' }));
    fireEvent.click(await sidebar.findByRole('link', { name: 'Inicio del panel' }));

    expect(
      await screen.findByRole('dialog', { name: 'Tenés cambios sin guardar' }),
    ).toBeInTheDocument();
  });

  test('en la página de un servicio, la barra lateral sigue marcando el área', async () => {
    await openServices(LABORAL_PATH);
    const sidebar = within(screen.getByRole('complementary', { name: 'Menú del panel' }));

    expect(sidebar.getByRole('link', { name: 'Servicios jurídicos' })).toHaveAttribute(
      'aria-current',
      'page',
    );
  });
});
