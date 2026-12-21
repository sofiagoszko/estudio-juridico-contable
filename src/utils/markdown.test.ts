import { expect, test } from 'vitest';
import { parseMarkdown } from '@/utils/markdown';

const plain = (text: string) => [{ text, bold: false }];

test('títulos, párrafos de varias líneas y listas', () => {
  const source = [
    '# Guía',
    '',
    '## Cómo guardar',
    'Cada sección tiene',
    'su botón.',
    '',
    '- Uno',
    '- Dos',
    '',
    '1. Primero',
    '2. Segundo',
  ].join('\n');

  expect(parseMarkdown(source)).toEqual([
    { type: 'heading', level: 1, content: plain('Guía') },
    { type: 'heading', level: 2, content: plain('Cómo guardar') },
    { type: 'paragraph', content: plain('Cada sección tiene su botón.') },
    { type: 'list', ordered: false, items: [plain('Uno'), plain('Dos')] },
    { type: 'list', ordered: true, items: [plain('Primero'), plain('Segundo')] },
  ]);
});

test('negrita dentro de un párrafo', () => {
  expect(parseMarkdown('Tocá **Guardar** al terminar.')).toEqual([
    {
      type: 'paragraph',
      content: [
        { text: 'Tocá ', bold: false },
        { text: 'Guardar', bold: true },
        { text: ' al terminar.', bold: false },
      ],
    },
  ]);
});

test('el HTML queda como texto, sin interpretarse', () => {
  expect(parseMarkdown('<img src=x onerror=alert(1)>')).toEqual([
    { type: 'paragraph', content: plain('<img src=x onerror=alert(1)>') },
  ]);
});

test('acepta saltos de línea de Windows', () => {
  expect(parseMarkdown('## Título\r\nTexto')).toEqual([
    { type: 'heading', level: 2, content: plain('Título') },
    { type: 'paragraph', content: plain('Texto') },
  ]);
});
