import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { App } from '@/app/App';
import { HomePage } from '@/features/home/HomePage';
import { SiteLayout } from '@/features/layout/SiteLayout';
import ejemplo from '@shared/content/ejemplo.json';
import { type Content, contentSchema } from '@shared/content/schema';

const example = contentSchema.parse(ejemplo);
const loadExample = () => Promise.resolve(example);

async function visit(url: string, loadContent: () => Promise<Content> = loadExample) {
  window.history.replaceState(null, '', url);
  const view = render(<App loadContent={loadContent} />);
  await screen.findByRole('banner');
  await screen.findAllByRole('heading', { level: 1 });
  return view;
}

afterEach(() => window.history.replaceState(null, '', '/'));

test.each([
  ['/', ejemplo.portada.titulo],
  ['/privacidad', 'Política de privacidad'],
  ['/privacidad/', 'Política de privacidad'],
  ['/aviso-legal', 'Aviso legal'],
  ['/aviso-legal/', 'Aviso legal'],
  ['/no-existe', 'No encontramos esta página'],
  ['/privacidad/vieja', 'No encontramos esta página'],
])('en %s, el único título principal es "%s"', async (url, title) => {
  await visit(url);

  expect(screen.getAllByRole('heading', { level: 1 })).toEqual([
    screen.getByRole('heading', { level: 1, name: title }),
  ]);
});

test('mientras carga, anuncia "Cargando…" y muestra un esqueleto sin contenido', () => {
  render(<App loadContent={() => new Promise(() => undefined)} />);

  expect(screen.getByRole('status')).toHaveTextContent('Cargando…');
  expect(screen.getByRole('main')).toHaveAttribute('aria-busy', 'true');
  expect(screen.queryByRole('heading')).not.toBeInTheDocument();
});

test('pide el contenido una sola vez al cargar', async () => {
  const load = vi.fn(loadExample);

  await visit('/', load);

  expect(load).toHaveBeenCalledOnce();
});

test('si la carga falla, muestra un mensaje amable, un mail de contacto y el foco va al título', async () => {
  await visit('/', () => Promise.reject(new TypeError('Failed to fetch')));

  const title = screen.getByRole('heading', { level: 1, name: 'No pudimos cargar el sitio' });
  expect(title).toHaveFocus();
  expect(screen.getByRole('button', { name: 'Reintentar' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'contacto@example.com' })).toHaveAttribute(
    'href',
    'mailto:contacto@example.com',
  );
});

test('"Reintentar" vuelve a pedir el contenido y muestra el sitio', async () => {
  const load = vi
    .fn<() => Promise<Content>>()
    .mockRejectedValueOnce(new TypeError('Failed to fetch'))
    .mockResolvedValueOnce(example);
  await visit('/', load);

  fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));

  expect(
    await screen.findByRole('heading', { level: 1, name: ejemplo.portada.titulo }),
  ).toBeInTheDocument();
  expect(load).toHaveBeenCalledTimes(2);
});

test('la política de privacidad muestra el texto del contenido y cómo volver', async () => {
  await visit('/privacidad');
  const main = within(screen.getByRole('main'));

  expect(main.getByText('Texto provisorio.')).toBeInTheDocument();
  expect(main.getByRole('heading', { level: 2, name: 'Marco legal' })).toBeInTheDocument();
  expect(main.getByRole('link', { name: 'Volver al inicio' })).toHaveAttribute('href', '/');
});

test('el aviso legal muestra su propio texto y no el de la política', async () => {
  await visit('/aviso-legal');
  const main = within(screen.getByRole('main'));

  expect(main.getByText('Qué ley se aplica.')).toBeInTheDocument();
  expect(main.queryByRole('heading', { name: 'Marco legal' })).not.toBeInTheDocument();
});

test('la página 404 ofrece volver al inicio, a los servicios y al contacto', async () => {
  await visit('/no-existe');
  const links = within(screen.getByRole('main')).getAllByRole('link');

  expect(links.map((link) => link.getAttribute('href'))).toEqual([
    '/',
    '/#juridicos',
    '/#contables',
    '/#contacto',
  ]);
});

test.each(['/privacidad', '/aviso-legal', '/no-existe'])(
  'en %s, el encabezado es azul desde el principio',
  async (url) => {
    await visit(url);

    expect(screen.getByRole('banner')).toHaveClass('bg-night-900');
  },
);

test('desde la política de privacidad, la navegación vuelve a las secciones del inicio', async () => {
  const { container } = await visit('/privacidad');
  const hrefs = [...container.querySelectorAll('header a, footer a')].map((link) =>
    link.getAttribute('href'),
  );

  expect(hrefs).toEqual(expect.arrayContaining(['/#inicio', '/#s-juridica-laboral', '/#contacto']));
  expect(hrefs.filter((href) => href?.startsWith('#'))).toEqual([]);
});

test('Contacto abre la política en una pestaña nueva, para no perder lo escrito', async () => {
  await visit('/');
  const contact = within(screen.getByRole('region', { name: 'Contacto' }));
  const link = await contact.findByRole('link', { name: /política de privacidad.*pestaña nueva/ });

  expect(link).toHaveAttribute('href', '/privacidad');
  expect(link).toHaveAttribute('target', '_blank');
});

test('al entrar con un ancla en la dirección, baja hasta ese servicio', async () => {
  const scrolledTo: string[] = [];
  Element.prototype.scrollIntoView = function (this: Element) {
    scrolledTo.push(this.id);
  };

  await visit('/#s-juridica-laboral');

  expect(scrolledTo).toEqual(['s-juridica-laboral']);
});

test('cada enlace interno de la navegación tiene su destino en la página', async () => {
  const { container } = await visit('/');
  const anchors = [...container.querySelectorAll('a[href^="#"]')].map((link) =>
    link.getAttribute('href')?.slice(1),
  );
  const missing = anchors.filter((id) => !id || !document.getElementById(id));

  expect(anchors).toContain('s-juridica-laboral');
  expect(missing).toEqual([]);
});

test('cambiar el mail de una profesional lo cambia en todo el sitio', () => {
  const { juridica, contable } = ejemplo.profesionales;
  const content = contentSchema.parse({
    ...ejemplo,
    profesionales: { juridica: { ...juridica, email: 'nuevo@example.com' }, contable },
  });
  const { container } = render(
    <SiteLayout content={content}>
      <HomePage content={content} />
    </SiteLayout>,
  );
  const about = within(screen.getByRole('region', { name: content.nosotras.titulo }));
  const contact = within(screen.getByRole('region', { name: 'Contacto' }));
  const footer = within(screen.getByRole('contentinfo'));

  for (const place of [about, contact, footer]) {
    expect(place.getByRole('link', { name: 'nuevo@example.com' })).toHaveAttribute(
      'href',
      'mailto:nuevo@example.com',
    );
  }
  expect(container).not.toHaveTextContent('juridico@example.com');
});

test('el sitio no muestra el teléfono ni el número de WhatsApp de las profesionales', () => {
  const content = contentSchema.parse(ejemplo);
  const { container } = render(
    <SiteLayout content={content}>
      <HomePage content={content} />
    </SiteLayout>,
  );

  for (const { telefono, whatsapp } of Object.values(content.profesionales)) {
    expect(container).not.toHaveTextContent(telefono);
    expect(container).not.toHaveTextContent(whatsapp);
  }
  expect(container.querySelector('a[href^="tel:"]')).toBeNull();
});
