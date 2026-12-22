import { expect, test } from 'vitest';
import { largoDeTexto, normalizarTexto, textoConFormato } from './rich-text';

const FORMATO =
  'El texto tiene un formato que el sitio no admite. Usá solo títulos, párrafos, listas, negrita, cursiva y enlaces.';
const ENLACE = 'Hay un enlace que no es válido. Tiene que empezar con https:// o ser un mail.';

const schema = textoConFormato('la política', 10);

const doc = (...content: unknown[]) => ({ type: 'doc', content });
const parrafo = (...content: unknown[]) => ({ type: 'paragraph', content });
const texto = (text: string, ...marks: unknown[]) => ({
  type: 'text',
  text,
  ...(marks.length > 0 && { marks }),
});
const enlace = (href: string) => texto('AAIP', { type: 'link', attrs: { href } });

const errores = (valor: unknown) =>
  schema.safeParse(valor).error?.issues.map(({ path, message }) => ({ path, message })) ?? [];

test('acepta todo lo que el sitio sabe mostrar', () => {
  const documento = doc(
    { type: 'heading', attrs: { level: 2 }, content: [texto('A')] },
    { type: 'heading', attrs: { level: 3 }, content: [texto('B')] },
    parrafo(texto('C', { type: 'bold' }, { type: 'italic' }), { type: 'hardBreak' }, texto('D')),
    { type: 'paragraph' },
    { type: 'bulletList', content: [{ type: 'listItem', content: [parrafo(texto('E'))] }] },
    {
      type: 'orderedList',
      attrs: { start: 3 },
      content: [{ type: 'listItem', content: [parrafo(texto('F'))] }],
    },
  );

  expect(schema.parse(documento)).toEqual(documento);
});

test.each(['https://www.argentina.gob.ar/aaip', 'mailto:juridico@example.com'])(
  'acepta un enlace a %s',
  (href) => {
    expect(errores(doc(parrafo(enlace(href))))).toEqual([]);
  },
);

test.each([
  'javascript:alert(1)',
  'JavaScript:alert(1)',
  ' javascript:alert(1)',
  'data:text/html,<script>alert(1)</script>',
  'http://example.com',
  '//example.com',
  '/admin',
  '',
])('rechaza un enlace a "%s"', (href) => {
  expect(errores(doc(parrafo(enlace(href))))).toEqual([{ path: [], message: ENLACE }]);
});

test.each<[string, unknown]>([
  ['una imagen', doc({ type: 'image', attrs: { src: 'https://example.com/a.png' } })],
  ['un título principal', doc({ type: 'heading', attrs: { level: 1 }, content: [texto('A')] })],
  ['un estilo desconocido', doc(parrafo(texto('A', { type: 'underline' })))],
  ['un texto plano', 'Tus datos se tratan según la ley.'],
  ['nada', null],
])('rechaza %s con un mensaje en español', (_caso, valor) => {
  expect(errores(valor)).toEqual([{ path: [], message: FORMATO }]);
});

test.each<[string, unknown]>([
  ['ausente', undefined],
  ['sin contenido', doc()],
  ['con un párrafo vacío, como lo manda el editor', doc({ type: 'paragraph' })],
  ['con solo espacios', doc(parrafo(texto('   ')))],
])('pide completar un texto %s', (_caso, valor) => {
  expect(errores(valor)).toEqual([{ path: [], message: 'Completá la política.' }]);
});

test('limita el largo contando solo el texto', () => {
  const largo = (cantidad: number) =>
    doc(parrafo(texto('a'.repeat(5))), parrafo(texto('b'.repeat(cantidad - 5))));

  expect(errores(largo(10))).toEqual([]);
  expect(errores(largo(11))).toEqual([
    { path: [], message: 'Acortá la política: admite hasta 10 caracteres.' },
  ]);
});

test('descarta los atributos que el sitio no usa', () => {
  const link = { type: 'link', attrs: { href: 'https://example.com', onclick: 'alert(1)' } };

  expect(schema.parse(doc(parrafo(texto('A', link))))).toEqual(
    doc(parrafo(texto('A', { type: 'link', attrs: { href: 'https://example.com' } }))),
  );
});

test('normalizarTexto quita lo que agrega el editor y conserva el resto', () => {
  const delEditor = doc(
    { type: 'heading', attrs: { level: 2, id: null }, content: [texto('Datos')] },
    {
      type: 'orderedList',
      attrs: { start: 1, type: null },
      content: [{ type: 'listItem', content: [parrafo(texto('Uno'))] }],
    },
    parrafo(
      texto('AAIP', {
        type: 'link',
        attrs: { href: 'https://example.com', target: '_blank', rel: 'noopener', class: null },
      }),
    ),
  );

  expect(normalizarTexto(delEditor)).toEqual(
    doc(
      { type: 'heading', attrs: { level: 2 }, content: [texto('Datos')] },
      {
        type: 'orderedList',
        attrs: { start: 1 },
        content: [{ type: 'listItem', content: [parrafo(texto('Uno'))] }],
      },
      parrafo(texto('AAIP', { type: 'link', attrs: { href: 'https://example.com' } })),
    ),
  );
});

test('normalizarTexto devuelve null si hay algo que el sitio no admite', () => {
  expect(normalizarTexto(doc({ type: 'blockquote', content: [parrafo(texto('A'))] }))).toBeNull();
});

test('largoDeTexto cuenta como la validación: sin espacios en los extremos y un emoji como uno', () => {
  expect(
    largoDeTexto({
      type: 'doc',
      content: [{ type: 'paragraph', content: [{ type: 'text', text: '  Hola 👋  ' }] }],
    }),
  ).toBe(6);
});
