import { render, screen, within } from '@testing-library/react';
import { expect, test } from 'vitest';
import { App } from '@/app/App';
import { HomePage } from '@/features/home/HomePage';
import { SiteLayout } from '@/features/layout/SiteLayout';
import ejemplo from '@shared/content/ejemplo.json';
import { contentSchema } from '@shared/content/schema';

test('muestra el título de la portada como único título principal', () => {
  render(<App />);

  expect(screen.getAllByRole('heading', { level: 1 })).toEqual([
    screen.getByRole('heading', { level: 1, name: ejemplo.portada.titulo }),
  ]);
});

test('al entrar con un ancla en la dirección, baja hasta ese servicio', () => {
  const scrolledTo: string[] = [];
  Element.prototype.scrollIntoView = function (this: Element) {
    scrolledTo.push(this.id);
  };
  window.history.replaceState(null, '', '#s-laboral');

  render(<App />);

  expect(scrolledTo).toEqual(['s-laboral']);
  window.history.replaceState(null, '', '/');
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
