import { render, screen, within } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import { App } from '@/app/App';
import { HomePage } from '@/features/home/HomePage';
import { SiteLayout } from '@/features/layout/SiteLayout';
import ejemplo from '@shared/content/ejemplo.json';
import { contentSchema } from '@shared/content/schema';

const visit = (url: string) => {
  window.history.replaceState(null, '', url);
  return render(<App />);
};

afterEach(() => window.history.replaceState(null, '', '/'));

test.each([
  ['/', ejemplo.portada.titulo],
  ['/privacidad', 'Política de privacidad'],
  ['/privacidad/', 'Política de privacidad'],
  ['/no-existe', ejemplo.portada.titulo],
])('en %s, el único título principal es "%s"', (url, title) => {
  visit(url);

  expect(screen.getAllByRole('heading', { level: 1 })).toEqual([
    screen.getByRole('heading', { level: 1, name: title }),
  ]);
});

test('la política de privacidad muestra el texto del contenido y cómo volver', () => {
  visit('/privacidad');
  const main = within(screen.getByRole('main'));

  expect(main.getByText('Texto provisorio.')).toBeInTheDocument();
  expect(main.getByRole('heading', { level: 2, name: 'Marco legal' })).toBeInTheDocument();
  expect(main.getByRole('link', { name: 'Volver al inicio' })).toHaveAttribute('href', '/');
});

test('el encabezado de la política de privacidad es azul desde el principio', () => {
  visit('/privacidad');

  expect(screen.getByRole('banner')).toHaveClass('bg-night-900');
});

test('desde la política de privacidad, la navegación vuelve a las secciones del inicio', () => {
  const { container } = visit('/privacidad');
  const hrefs = [...container.querySelectorAll('header a, footer a')].map((link) =>
    link.getAttribute('href'),
  );

  expect(hrefs).toEqual(expect.arrayContaining(['/#inicio', '/#s-laboral', '/#contacto']));
  expect(hrefs.filter((href) => href?.startsWith('#'))).toEqual([]);
});

test('Contacto abre la política en una pestaña nueva, para no perder lo escrito', () => {
  visit('/');
  const contact = within(screen.getByRole('region', { name: 'Contacto' }));
  const link = contact.getByRole('link', { name: /política de privacidad.*pestaña nueva/ });

  expect(link).toHaveAttribute('href', '/privacidad');
  expect(link).toHaveAttribute('target', '_blank');
});

test('al entrar con un ancla en la dirección, baja hasta ese servicio', () => {
  const scrolledTo: string[] = [];
  Element.prototype.scrollIntoView = function (this: Element) {
    scrolledTo.push(this.id);
  };

  visit('/#s-laboral');

  expect(scrolledTo).toEqual(['s-laboral']);
});

test('cada enlace interno de la navegación tiene su destino en la página', () => {
  const { container } = render(<App />);
  const anchors = [...container.querySelectorAll('a[href^="#"]')].map((link) =>
    link.getAttribute('href')?.slice(1),
  );
  const missing = anchors.filter((id) => !id || !document.getElementById(id));

  expect(anchors).toContain('s-laboral');
  expect(missing).toEqual([]);
});

test('cambiar el teléfono y el mail de una profesional los cambia en todo el sitio', () => {
  const [laura, carolina] = ejemplo.profesionales;
  const content = contentSchema.parse({
    ...ejemplo,
    profesionales: [
      { ...laura, telefono: '+54 9 11 4444-5555', email: 'nuevo@example.com' },
      carolina,
    ],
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
  for (const place of [contact, footer]) {
    expect(place.getByRole('link', { name: '+54 9 11 4444-5555' })).toHaveAttribute(
      'href',
      'tel:+5491144445555',
    );
  }
  expect(container).not.toHaveTextContent('juridico@example.com');
  expect(container).not.toHaveTextContent('+54 9 221 555-0101');
});
