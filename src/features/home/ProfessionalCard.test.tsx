import { render, screen } from '@testing-library/react';
import { beforeEach, expect, test } from 'vitest';
import ejemplo from '@shared/content/ejemplo.json';
import { contentSchema } from '@shared/content/schema';
import { ProfessionalCard } from '@/features/home/ProfessionalCard';
import { profesionalDeArea } from '@shared/whatsapp';

const laura = profesionalDeArea(contentSchema.parse(ejemplo).profesionales, 'juridica');

beforeEach(() => {
  render(<ProfessionalCard professional={laura} />);
});

test('muestra los datos de la profesional', () => {
  expect(screen.getByRole('heading', { level: 3, name: 'Dra. Laura Fernández' })).toBeVisible();
  expect(
    screen.getByText('Abogada (UBA) · Colegio de Abogados, T.º 58 F.º 214'),
  ).toBeInTheDocument();
  expect(screen.getByText(laura.descripcion)).toBeInTheDocument();
});

test('la foto tiene texto alternativo con su nombre', () => {
  expect(screen.getByRole('img', { name: 'Foto de Dra. Laura Fernández' })).toHaveAttribute(
    'src',
    '/media/profile.webp',
  );
});

test('enlaza su mail y su WhatsApp', () => {
  const whatsapp = screen.getByRole<HTMLAnchorElement>('link', {
    name: 'Escribir por WhatsApp a Dra. Laura Fernández',
  });
  const url = new URL(whatsapp.href);

  expect(screen.getByRole('link', { name: 'juridico@example.com' })).toHaveAttribute(
    'href',
    'mailto:juridico@example.com',
  );
  expect(url.origin + url.pathname).toBe('https://wa.me/5492215550101');
  expect(url.searchParams.get('text')).toBe('Hola Laura, quiero hacer una consulta.');
});
