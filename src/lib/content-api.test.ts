import { expect, test, vi } from 'vitest';
import { fetchContent } from '@/lib/content-api';
import contenidoCompleto from '@shared/content/ejemplo.json';
import { publicContentSchema } from '@shared/content/schema';

const ejemplo = publicContentSchema.parse(contenidoCompleto);
const signal = new AbortController().signal;
const respondWith = (response: Response) => vi.fn<typeof fetch>(() => Promise.resolve(response));

test('pide /api/content y devuelve el contenido validado', async () => {
  const fetchFn = respondWith(Response.json(ejemplo));

  const content = await fetchContent(signal, fetchFn);

  expect(content.portada.titulo).toBe(ejemplo.portada.titulo);
  expect(fetchFn).toHaveBeenCalledWith('/api/content', expect.objectContaining({ method: 'GET' }));
});

test('un error de la API se trata como error', async () => {
  const fetchFn = respondWith(
    Response.json({ error: { code: 'internal_error', message: 'Falló.' } }, { status: 500 }),
  );

  await expect(fetchContent(signal, fetchFn)).rejects.toMatchObject({ kind: 'server' });
});

test('un error de red se trata como error', async () => {
  const fetchFn = vi.fn<typeof fetch>(() => Promise.reject(new TypeError('Failed to fetch')));

  await expect(fetchContent(signal, fetchFn)).rejects.toMatchObject({ kind: 'network' });
});

test.each([
  ['no es JSON', new Response('<!doctype html>', { status: 200 })],
  ['no valida con el esquema', Response.json({ ...ejemplo, profesionales: [] })],
])('una respuesta que %s se trata como error', async (_caso, response) => {
  await expect(fetchContent(signal, respondWith(response))).rejects.toMatchObject({
    kind: 'server',
  });
});
