import { expect, test, vi } from 'vitest';
import { fetchContent } from '@/lib/content-api';
import ejemplo from '@shared/content/ejemplo.json';

const signal = new AbortController().signal;
const respondWith = (response: Response) => vi.fn<typeof fetch>(() => Promise.resolve(response));

test('pide /api/content y devuelve el contenido validado', async () => {
  const fetchFn = respondWith(Response.json(ejemplo));

  const content = await fetchContent(signal, fetchFn);

  expect(content.portada.titulo).toBe(ejemplo.portada.titulo);
  expect(fetchFn).toHaveBeenCalledWith('/api/content', expect.objectContaining({ signal }));
});

test('un error de la API se trata como error', async () => {
  const fetchFn = respondWith(
    Response.json({ error: { code: 'internal_error' } }, { status: 500 }),
  );

  await expect(fetchContent(signal, fetchFn)).rejects.toThrow('respondió 500');
});

test('un error de red se trata como error', async () => {
  const fetchFn = vi.fn<typeof fetch>(() => Promise.reject(new TypeError('Failed to fetch')));

  await expect(fetchContent(signal, fetchFn)).rejects.toThrow('Failed to fetch');
});

test('una respuesta que no es JSON se trata como error', async () => {
  const fetchFn = respondWith(new Response('<!doctype html>', { status: 200 }));

  await expect(fetchContent(signal, fetchFn)).rejects.toThrow();
});

test('una respuesta que no valida con el esquema se trata como error', async () => {
  const fetchFn = respondWith(Response.json({ ...ejemplo, profesionales: [] }));

  await expect(fetchContent(signal, fetchFn)).rejects.toThrow('documento inválido');
});
