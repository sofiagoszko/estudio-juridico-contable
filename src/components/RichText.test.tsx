import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import type { TextoConFormato } from '@shared/content/rich-text';
import { RichText } from '@/components/RichText';

const renderBlocks = (...content: TextoConFormato['content']) =>
  render(<RichText text={{ type: 'doc', content }} />).container;

test('muestra títulos, párrafos y saltos de línea', () => {
  const container = renderBlocks(
    { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Tus datos' }] },
    { type: 'heading', attrs: { level: 3 }, content: [{ type: 'text', text: 'Finalidad' }] },
    {
      type: 'paragraph',
      content: [
        { type: 'text', text: 'Primera línea' },
        { type: 'hardBreak' },
        { type: 'text', text: 'Segunda línea' },
      ],
    },
  );

  expect(screen.getByRole('heading', { level: 2, name: 'Tus datos' })).toBeInTheDocument();
  expect(screen.getByRole('heading', { level: 3, name: 'Finalidad' })).toBeInTheDocument();
  expect(container.querySelector('p')?.innerHTML).toBe('Primera línea<br>Segunda línea');
});

test('muestra listas con viñetas y numeradas', () => {
  renderBlocks(
    {
      type: 'bulletList',
      content: [
        {
          type: 'listItem',
          content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Nombre' }] }],
        },
      ],
    },
    {
      type: 'orderedList',
      attrs: { start: 3 },
      content: [
        {
          type: 'listItem',
          content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Email' }] }],
        },
      ],
    },
  );
  const [bullets, numbers] = screen.getAllByRole('list');

  expect(bullets?.tagName).toBe('UL');
  expect(bullets).toHaveTextContent('Nombre');
  expect(numbers?.tagName).toBe('OL');
  expect(numbers).toHaveAttribute('start', '3');
});

test('combina negrita, cursiva y enlace en el mismo texto', () => {
  renderBlocks({
    type: 'paragraph',
    content: [
      {
        type: 'text',
        text: 'AAIP',
        marks: [
          { type: 'bold' },
          { type: 'italic' },
          { type: 'link', attrs: { href: 'https://www.argentina.gob.ar/aaip' } },
        ],
      },
    ],
  });
  const link = screen.getByRole('link', { name: 'AAIP' });

  expect(link).toHaveAttribute('href', 'https://www.argentina.gob.ar/aaip');
  expect(link.querySelector('em strong')).toHaveTextContent('AAIP');
});

test('un texto con <script> se muestra como texto y no crea el elemento', () => {
  const attack = '<script>alert(1)</script><img src=x onerror=alert(1)>';
  const container = renderBlocks({
    type: 'paragraph',
    content: [{ type: 'text', text: attack }],
  });

  expect(screen.getByText(attack)).toBeInTheDocument();
  expect(container.querySelector('script, img')).toBeNull();
});
