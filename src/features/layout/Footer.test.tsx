import { render, screen, within } from '@testing-library/react';
import { beforeEach, expect, test } from 'vitest';
import ejemplo from '@shared/content/ejemplo.json';
import { contentSchema } from '@shared/content/schema';
import { Footer } from '@/features/layout/Footer';

const content = contentSchema.parse(ejemplo);

beforeEach(() => {
  render(<Footer content={content} inert={false} />);
});

test('enlaza las cuatro secciones', () => {
  const sections = within(screen.getByRole('navigation', { name: 'Secciones' }));

  expect(
    sections.getAllByRole('link').map((link) => [link.textContent, link.getAttribute('href')]),
  ).toEqual([
    ['Servicios jurídicos', '#juridicos'],
    ['Servicios contables', '#contables'],
    ['Sobre nosotras', '#nosotros'],
    ['Contacto', '#contacto'],
  ]);
});

test.each([
  ['Jurídico', content.profesionales.juridica.email],
  ['Contable', content.profesionales.contable.email],
])('muestra el mail del área: %s', (label, email) => {
  const link = screen.getByRole('link', { name: email });

  expect(link).toHaveAttribute('href', `mailto:${email}`);
  expect(link.parentElement).toHaveTextContent(`${label}: ${email}`);
});

test('enlaza la política de privacidad y el aviso legal, e informa el órgano de control', () => {
  expect(screen.getByRole('link', { name: 'Política de privacidad' })).toHaveAttribute(
    'href',
    '/privacidad',
  );
  expect(screen.getByRole('link', { name: 'Aviso legal' })).toHaveAttribute('href', '/aviso-legal');
  expect(screen.getByText(/Agencia de Acceso a la Información Pública/)).toBeInTheDocument();
});
