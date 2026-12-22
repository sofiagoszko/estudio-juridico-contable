import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { ADMIN_SIDEBAR_STORAGE_KEY } from '@/config';
import { defaultHandlers, mockApi, renderPanel } from '@/features/admin/test-helpers';

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('saludo', () => {
  test('con el nombre de ADMIN_NAMES', async () => {
    mockApi(defaultHandlers());
    renderPanel();

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Hola, Laura' }),
    ).toBeInTheDocument();
  });

  test('sin nombre, solo "Hola", y abajo se ve el mail', async () => {
    mockApi({
      ...defaultHandlers(),
      '/api/admin/me': () => Response.json({ email: 'otra@example.com', nombre: null }),
    });
    renderPanel();

    expect(await screen.findByRole('heading', { level: 1, name: 'Hola' })).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Sesión iniciada como otra@example.com' }),
    ).toBeInTheDocument();
  });
});

test('el inicio lista cada sección con su última modificación, en horario de Argentina', async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-21T13:00:00Z'));
  mockApi({
    ...defaultHandlers(),
    '/api/admin/resumen': () =>
      Response.json({
        secciones: [
          { seccion: 'portada', updatedAt: '2026-12-21T12:00:00Z', updatedBy: 'Carolina' },
          { seccion: 'seo', updatedAt: null, updatedBy: null },
        ],
      }),
  });
  renderPanel();
  const main = within(screen.getByRole('main'));

  const portada = await main.findByRole('link', { name: /^Portada/ });
  expect(portada).toHaveTextContent('Modificado hoy por Carolina');
  expect(portada).toHaveAttribute('href', '/admin/portada');
  expect(main.getByRole('link', { name: /^SEO/ })).toHaveTextContent('Sin cambios todavía');
  expect(main.getAllByRole('link')).toHaveLength(8);
});

test('si el resumen falla, lo dice y "Reintentar" lo vuelve a pedir', async () => {
  const handlers = defaultHandlers();
  const fetchMock = mockApi({
    ...handlers,
    '/api/admin/resumen': () =>
      Response.json(
        { error: { code: 'internal_error', message: 'Tuvimos un problema.' } },
        { status: 500 },
      ),
  });
  renderPanel();

  expect(await screen.findByRole('alert')).toHaveTextContent('Tuvimos un problema.');
  fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));

  await waitFor(() =>
    expect(fetchMock.mock.calls.filter(([url]) => url === '/api/admin/resumen')).toHaveLength(2),
  );
});

test('con la sesión vencida, ofrece volver a entrar en otra pestaña', async () => {
  mockApi({
    ...defaultHandlers(),
    '/api/admin/resumen': () => new Response(null, { status: 302 }),
  });
  renderPanel();

  const alert = await screen.findByRole('alert');
  expect(alert).toHaveTextContent('Tu sesión venció');
  expect(within(alert).getByRole('link', { name: /Volver a entrar/ })).toHaveAttribute(
    'target',
    '_blank',
  );
});

describe('barra lateral', () => {
  test('marca la sección actual y al navegar cambia el título y lleva el foco al contenido', async () => {
    mockApi(defaultHandlers());
    renderPanel();
    const sidebar = within(screen.getByRole('complementary', { name: 'Menú del panel' }));
    await screen.findByRole('heading', { level: 1, name: 'Hola, Laura' });

    expect(sidebar.getByRole('link', { name: 'Inicio del panel' })).toHaveAttribute(
      'aria-current',
      'page',
    );

    fireEvent.click(sidebar.getByRole('link', { name: 'Servicios jurídicos' }));

    const title = await screen.findByRole('heading', { level: 1, name: 'Servicios jurídicos' });
    await waitFor(() => expect(title).toHaveFocus());
    expect(sidebar.getByRole('link', { name: 'Servicios jurídicos' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(
      within(screen.getByRole('banner')).getByText('Servicios jurídicos', { selector: 'p' }),
    ).toBeInTheDocument();
    expect(document.title).toBe('Servicios jurídicos · Panel de administración');
  });

  test('tiene todas las secciones, en el orden pedido', async () => {
    mockApi(defaultHandlers());
    renderPanel();
    const sidebar = within(screen.getByRole('complementary', { name: 'Menú del panel' }));
    const nav = within(sidebar.getByRole('navigation', { name: 'Secciones del panel' }));

    expect(nav.getAllByRole('link').map((link) => link.textContent)).toEqual([
      'Inicio del panel',
      'Portada',
      'Servicios jurídicos',
      'Servicios contables',
      'Sobre nosotras',
      'Profesionales',
      'Contacto y pie',
      'SEO',
      'Privacidad',
      'Últimas versiones',
    ]);
    await screen.findByRole('heading', { level: 1, name: 'Hola, Laura' });
  });

  test('se pliega desde el encabezado y recuerda la preferencia', async () => {
    mockApi(defaultHandlers());
    const { unmount } = renderPanel();
    const toggle = screen.getByRole('button', { name: 'Ocultar el menú' });

    fireEvent.click(toggle);

    expect(screen.queryByRole('complementary', { name: 'Menú del panel' })).not.toBeInTheDocument();
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(toggle).toHaveAccessibleName('Mostrar el menú');
    expect(localStorage.getItem(ADMIN_SIDEBAR_STORAGE_KEY)).toBe('true');
    await screen.findByRole('heading', { level: 1, name: 'Hola, Laura' });

    unmount();
    renderPanel();

    expect(screen.getByRole('button', { name: 'Mostrar el menú' })).toBeInTheDocument();
    await screen.findByRole('heading', { level: 1, name: 'Hola, Laura' });
  });

  test('se pliega aunque el navegador no deje guardar la preferencia', async () => {
    mockApi(defaultHandlers());
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('SecurityError');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('SecurityError');
    });
    renderPanel();

    fireEvent.click(screen.getByRole('button', { name: 'Ocultar el menú' }));

    expect(screen.getByRole('button', { name: 'Mostrar el menú' })).toBeInTheDocument();
    await screen.findByRole('heading', { level: 1, name: 'Hola, Laura' });
  });

  test('"Cerrar sesión" lleva al cierre de sesión de Access', async () => {
    mockApi(defaultHandlers());
    renderPanel();
    const sidebar = within(screen.getByRole('complementary', { name: 'Menú del panel' }));

    fireEvent.click(await sidebar.findByRole('button', { name: 'Sesión iniciada como Laura' }));

    expect(sidebar.getByText('laura@example.com')).toBeVisible();
    expect(sidebar.getByRole('link', { name: 'Cerrar sesión' })).toHaveAttribute(
      'href',
      '/cdn-cgi/access/logout',
    );
  });
});

describe('menú del celular', () => {
  test('se maneja con teclado: el foco queda adentro y Escape lo cierra', async () => {
    mockApi(defaultHandlers());
    renderPanel();
    const button = screen.getByRole('button', { name: 'Menú' });

    fireEvent.click(button);

    expect(button).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('main')).toHaveAttribute('inert');
    const panel = document.getElementById(button.getAttribute('aria-controls') ?? '');
    expect(panel).toBeVisible();

    const lastButton = await within(panel ?? document.body).findByRole('button', {
      name: 'Sesión iniciada como Laura',
    });
    lastButton.focus();
    fireEvent.keyDown(document, { key: 'Tab' });
    expect(button).toHaveFocus();

    fireEvent.keyDown(document, { key: 'Escape' });

    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(button).toHaveFocus();
    expect(screen.getByRole('main')).not.toHaveAttribute('inert');
  });

  test('elegir una sección cierra el menú', async () => {
    mockApi(defaultHandlers());
    renderPanel();
    const button = screen.getByRole('button', { name: 'Menú' });
    fireEvent.click(button);
    const panel = within(document.getElementById('menu-panel') ?? document.body);

    fireEvent.click(panel.getByRole('link', { name: 'Portada' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Portada' })).toBeInTheDocument();
    expect(button).toHaveAttribute('aria-expanded', 'false');
  });
});

test('una dirección que no existe dentro del panel lo dice y ofrece volver', async () => {
  mockApi(defaultHandlers());
  renderPanel('/admin/no-existe');

  expect(
    await screen.findByRole('heading', { level: 1, name: 'Página no encontrada' }),
  ).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Volver al inicio del panel' })).toHaveAttribute(
    'href',
    '/admin',
  );
});
