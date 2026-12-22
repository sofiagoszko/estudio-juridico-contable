import ejemplo from '@shared/content/ejemplo.json';
import { contentSchema, type Servicio } from '@shared/content/schema';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';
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

const jsonBody = (init?: RequestInit): unknown =>
  typeof init?.body === 'string' ? JSON.parse(init.body) : undefined;

function sectionHandler(seccion: string, data: unknown) {
  return (init?: RequestInit) =>
    init?.method === 'PUT'
      ? Response.json({ hash: NEW_HASH })
      : Response.json({ seccion, data, hash: HASH });
}

async function openServices(path = '/admin/servicios-juridicos', overrides: ApiHandlers = {}) {
  const fetchMock = mockApi({
    ...defaultHandlers(),
    [JURIDICOS]: sectionHandler('servicios-juridicos', areas.juridica),
    [CONTABLES]: sectionHandler('servicios-contables', areas.contable),
    '/api/admin/content/profesionales': () =>
      Response.json({ seccion: 'profesionales', data: profesionales, hash: HASH }),
    ...overrides,
  });
  renderPanel(path);
  await screen.findByLabelText('Título del área');

  const puts = () =>
    fetchMock.mock.calls
      .filter(([, init]) => init?.method === 'PUT')
      .map(([url, init]) => ({ url, body: jsonBody(init) }));

  return { fetchMock, puts };
}

const services = () => screen.getAllByRole('group', { name: /^Servicio \d+ de \d+:/ });
const service = (name: string) =>
  within(screen.getByRole('group', { name: new RegExp(`: ${name}$`) }));
const edit = (field: HTMLElement, value: string) => fireEvent.change(field, { target: { value } });

afterEach(() => {
  vi.restoreAllMocks();
});

test('muestra el área con sus servicios y, recién cargada, no hay nada para guardar', async () => {
  await openServices();

  expect(screen.getByLabelText('Título del área')).toHaveValue(areas.juridica.titulo);
  expect(services()).toHaveLength(4);
  expect(screen.queryByLabelText('Nota sobre el abono')).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Guardar' })).toBeDisabled();
});

test('Servicios contables también tiene la nota sobre el abono', async () => {
  await openServices('/admin/servicios-contables');

  expect(screen.getByLabelText('Nota sobre el abono')).toHaveValue(areas.contable.notaAbono);
  expect(services()).toHaveLength(6);
});

describe('contadores', () => {
  test('el resumen cuenta hasta 45 y la descripción hasta 160, y avisan cuánto sobra', async () => {
    await openServices();
    const laboral = service('Laboral');
    const resumen = laboral.getByLabelText('Resumen para el menú');

    expect(resumen).toHaveAccessibleDescription(expect.stringContaining('35 de 45 caracteres'));
    expect(laboral.getByLabelText('Descripción')).toHaveAccessibleDescription(
      expect.stringContaining('de 160 caracteres'),
    );

    edit(resumen, 'x'.repeat(48));

    expect(await laboral.findByText('48 de 45 caracteres: sobran 3')).toBeInTheDocument();
  });

  test('cuentan igual que la validación: un emoji ocupa 2', async () => {
    await openServices();
    const resumen = service('Laboral').getByLabelText('Resumen para el menú');

    edit(resumen, 'Hola 👋');

    expect(await service('Laboral').findByText('7 de 45 caracteres')).toBeInTheDocument();
  });
});

describe('agregar', () => {
  test('suma un servicio al final, lleva el foco a su título y el enlace sigue al título', async () => {
    await openServices();

    fireEvent.click(screen.getByRole('button', { name: 'Agregar servicio' }));

    const nuevo = within(
      await screen.findByRole('group', { name: 'Servicio 5 de 5: Servicio sin título' }),
    );
    const titulo = nuevo.getByLabelText('Título');
    await waitFor(() => expect(titulo).toHaveFocus());
    expect(screen.getByText('Se agregó un servicio en la posición 5 de 5.')).toBeInTheDocument();

    edit(titulo, 'Derecho del consumidor');

    expect(await nuevo.findByText('/#s-juridica-derecho-del-consumidor')).toBeInTheDocument();
  });

  test('si el id ya existe, le agrega un sufijo', async () => {
    await openServices();

    edit(service('Laboral').getByLabelText('Título'), 'Siniestros');

    expect(await screen.findByText('/#s-juridica-siniestros-2')).toBeInTheDocument();
  });

  test('con 20 servicios no deja agregar más y explica por qué', async () => {
    const veinte: Servicio[] = Array.from({ length: 20 }, (_, index) => ({
      id: `juridica-servicio-${index + 1}`,
      titulo: `Servicio ${index + 1}`,
      resumenMenu: 'Resumen',
      descripcion: 'Descripción',
    }));
    await openServices('/admin/servicios-juridicos', {
      [JURIDICOS]: sectionHandler('servicios-juridicos', { ...areas.juridica, servicios: veinte }),
    });

    expect(screen.getByRole('button', { name: 'Agregar servicio' })).toBeDisabled();
    expect(screen.getByText(/Ya hay 20 servicios, el máximo por área/)).toBeInTheDocument();
  });
});

describe('quitar', () => {
  test('pide confirmación y "Cancelar" no quita nada', async () => {
    await openServices();
    const quitar = service('Laboral').getByRole('button', { name: 'Quitar Laboral' });

    quitar.focus();
    fireEvent.click(quitar);
    const dialog = within(await screen.findByRole('dialog', { name: '¿Quitar «Laboral»?' }));
    fireEvent.click(dialog.getByRole('button', { name: 'Cancelar' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(services()).toHaveLength(4);
    expect(quitar).toHaveFocus();
  });

  test('al confirmar, lo quita, lo anuncia y se guarda sin él', async () => {
    const { puts } = await openServices();

    fireEvent.click(service('Laboral').getByRole('button', { name: 'Quitar Laboral' }));
    const dialog = within(await screen.findByRole('dialog'));
    fireEvent.click(dialog.getByRole('button', { name: 'Quitar' }));

    await waitFor(() => expect(services()).toHaveLength(3));
    expect(screen.getByText('Se quitó «Laboral».')).toBeInTheDocument();
    await waitFor(() => expect(service('Siniestros').getByLabelText('Título')).toHaveFocus());

    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }));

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
              .map((servicio) => ({ ...servicio, mensajeWhatsapp: '' })),
          },
        },
      },
    ]);
  });

  test('si queda un solo servicio, no se puede quitar', async () => {
    await openServices('/admin/servicios-juridicos', {
      [JURIDICOS]: sectionHandler('servicios-juridicos', {
        ...areas.juridica,
        servicios: areas.juridica.servicios.slice(0, 1),
      }),
    });

    expect(screen.getByRole('button', { name: 'Quitar Familia y sucesiones' })).toBeDisabled();
    expect(screen.getByText(/el único no se puede quitar/)).toBeInTheDocument();
  });
});

describe('reordenar', () => {
  test('"Bajar" mueve el servicio, lo anuncia y el foco lo acompaña', async () => {
    await openServices();
    const titles = () => services().map((group) => within(group).getByRole('heading').textContent);

    expect(service('Familia y sucesiones').getByRole('button', { name: /^Subir/ })).toBeDisabled();

    fireEvent.click(service('Familia y sucesiones').getByRole('button', { name: /^Bajar/ }));

    await waitFor(() =>
      expect(titles()).toEqual([
        'Servicio 1 de 4: Laboral',
        'Servicio 2 de 4: Familia y sucesiones',
        'Servicio 3 de 4: Siniestros',
        'Servicio 4 de 4: Otros servicios',
      ]),
    );
    expect(
      screen.getByText('«Familia y sucesiones» quedó en la posición 2 de 4.'),
    ).toBeInTheDocument();
    await waitFor(() =>
      expect(
        service('Familia y sucesiones').getByRole('button', { name: 'Bajar Familia y sucesiones' }),
      ).toHaveFocus(),
    );
  });

  test('al llegar al final, el foco pasa a "Subir" porque "Bajar" queda deshabilitado', async () => {
    await openServices();

    fireEvent.click(service('Siniestros').getByRole('button', { name: /^Bajar/ }));

    await waitFor(() =>
      expect(service('Siniestros').getByRole('button', { name: 'Subir Siniestros' })).toHaveFocus(),
    );
    expect(service('Siniestros').getByRole('button', { name: 'Bajar Siniestros' })).toBeDisabled();
  });
});

describe('mensaje de WhatsApp', () => {
  const testLink = () =>
    new URL(
      service('Laboral')
        .getByRole('link', { name: /^Probar enlace/ })
        .getAttribute('href') ?? '',
    );

  test('vacío, muestra y usa el mensaje por defecto', async () => {
    await openServices();
    const mensaje = await waitFor(() => {
      const field = service('Laboral').getByLabelText('Mensaje de WhatsApp');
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
    expect(service('Laboral').getByRole('link', { name: /^Probar enlace/ })).toHaveAttribute(
      'target',
      '_blank',
    );
  });

  test('con un mensaje propio se usa ese, y "Usar el mensaje por defecto" lo vacía', async () => {
    await openServices();
    const mensaje = service('Laboral').getByLabelText('Mensaje de WhatsApp');
    await service('Laboral').findByRole('link', { name: /^Probar enlace/ });

    edit(mensaje, 'Hola, me despidieron.');

    await waitFor(() => expect(testLink().searchParams.get('text')).toBe('Hola, me despidieron.'));

    fireEvent.click(
      service('Laboral').getByRole('button', { name: 'Usar el mensaje por defecto' }),
    );

    expect(mensaje).toHaveValue('');
    await waitFor(() =>
      expect(testLink().searchParams.get('text')).toBe(
        'Hola Laura, quiero hacer una consulta sobre laboral.',
      ),
    );
  });
});

test('guardar Servicios jurídicos solo envía esa sección, con los cambios y el orden nuevo', async () => {
  const { puts } = await openServices();

  edit(service('Laboral').getByLabelText('Título'), 'Derecho laboral');
  fireEvent.click(await screen.findByRole('button', { name: /^Subir Derecho laboral/ }));
  fireEvent.click(await screen.findByRole('button', { name: 'Guardar' }));

  await waitFor(() => expect(puts()).toHaveLength(1));
  const [familia, laboral, ...resto] = areas.juridica.servicios.map((servicio) => ({
    ...servicio,
    mensajeWhatsapp: '',
  }));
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
