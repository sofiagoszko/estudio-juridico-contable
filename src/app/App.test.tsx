import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { App } from '@/app/App';
import ejemplo from '@shared/content/ejemplo.json';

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
