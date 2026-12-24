import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import * as z from 'zod';
import { ApiError, apiRequest } from '@/lib/api';

const okSchema = z.object({ ok: z.literal(true) });

const respond = (response: Response) => vi.fn<typeof fetch>(() => Promise.resolve(response));

const errorBody = (status: number, message: string, fields?: unknown) =>
  Response.json({ error: { code: 'x', message, fields } }, { status });

async function failure(fetchFn: typeof fetch): Promise<ApiError> {
  const error: unknown = await apiRequest('/api/admin/me', okSchema, { fetchFn }).catch(
    (reason: unknown) => reason,
  );
  if (!(error instanceof ApiError)) throw new Error('Se esperaba un ApiError');
  return error;
}

describe('apiRequest', () => {
  test('devuelve la respuesta validada', async () => {
    const fetchFn = respond(Response.json({ ok: true }));

    await expect(apiRequest('/api/admin/me', okSchema, { fetchFn })).resolves.toEqual({ ok: true });
  });

  test('envía JSON con el método y el cuerpo, y no sigue redirecciones', async () => {
    const fetchFn = respond(Response.json({ ok: true }));

    await apiRequest('/api/admin/content/portada', okSchema, {
      method: 'PUT',
      body: { hash: 'h', data: { titulo: 'Nuevo' } },
      fetchFn,
    });

    const [, init] = fetchFn.mock.calls[0] ?? [];
    expect(init).toMatchObject({
      method: 'PUT',
      redirect: 'manual',
      headers: { 'Content-Type': 'application/json' },
      body: '{"hash":"h","data":{"titulo":"Nuevo"}}',
    });
  });

  test('envía un archivo tal cual, con su tipo', async () => {
    const fetchFn = respond(Response.json({ ok: true }));
    const image = new Blob([new Uint8Array([1, 2, 3])], { type: 'image/webp' });

    await apiRequest('/api/admin/media?uso=portada', okSchema, {
      method: 'POST',
      body: image,
      fetchFn,
    });

    const [, init] = fetchFn.mock.calls[0] ?? [];
    expect(init).toMatchObject({
      method: 'POST',
      headers: { 'Content-Type': 'image/webp' },
      body: image,
    });
  });

  test('400: usa el mensaje del Worker y conserva los errores por campo', async () => {
    const fields = [{ path: 'data.titulo', message: 'Completá el título.' }];

    const error = await failure(respond(errorBody(400, 'Revisá los campos marcados.', fields)));

    expect(error).toMatchObject({
      kind: 'validation',
      message: 'Revisá los campos marcados.',
      fields,
    });
  });

  test.each([
    [401, 'session'],
    [403, 'forbidden'],
    [404, 'not-found'],
    [409, 'conflict'],
    [413, 'too-large'],
    [500, 'server'],
  ] as const)('%i da el tipo %s con el mensaje del Worker', async (status, kind) => {
    const error = await failure(respond(errorBody(status, 'Mensaje del Worker.')));

    expect(error).toMatchObject({ kind, message: 'Mensaje del Worker.', fields: [] });
  });

  test('un 413 sin cuerpo legible da un mensaje genérico', async () => {
    const error = await failure(respond(new Response('', { status: 413 })));

    expect(error).toMatchObject({
      kind: 'too-large',
      message: 'Tuvimos un problema. Probá de nuevo en unos minutos.',
    });
  });

  test.each([
    [
      'la redirección de Access al login',
      Response.redirect('https://equipo.cloudflareaccess.com/', 302),
    ],
    ['un 401 sin cuerpo', new Response(null, { status: 401 })],
  ])('%s cuenta como sesión vencida', async (_caso, response) => {
    const error = await failure(respond(response));

    expect(error).toMatchObject({
      kind: 'session',
      message: 'Tu sesión venció. Volvé a entrar para seguir.',
    });
  });

  test('sin conexión da un error de red', async () => {
    const error = await failure(() => Promise.reject(new TypeError('Failed to fetch')));

    expect(error).toMatchObject({
      kind: 'network',
      message: 'No pudimos conectarnos. Revisá tu conexión a internet y probá de nuevo.',
    });
  });

  describe('tiempo de espera', () => {
    const untilAborted = (signal?: AbortSignal | null) =>
      new Promise<never>((_resolve, reject) => {
        signal?.addEventListener('abort', () => reject(new DOMException('Cortado', 'AbortError')));
      });

    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    test.each<[string, typeof fetch]>([
      ['el servidor no responde', (_path, init) => untilAborted(init?.signal)],
      [
        'la respuesta se corta por la mitad',
        (_path, init) => {
          const response = Response.json({ ok: true });
          vi.spyOn(response, 'text').mockImplementation(() => untilAborted(init?.signal));
          return Promise.resolve(response);
        },
      ],
    ])('si %s, corta y da un error de red', async (_caso, fetchFn) => {
      const request = apiRequest('/api/admin/me', okSchema, { fetchFn, timeoutMs: 1000 });
      const settled = vi.fn();
      request.catch(settled);

      await vi.advanceTimersByTimeAsync(999);
      expect(settled).not.toHaveBeenCalled();

      await vi.advanceTimersByTimeAsync(1);
      await expect(request).rejects.toMatchObject({ kind: 'network' });
    });

    test('una respuesta a tiempo no deja ningún temporizador pendiente', async () => {
      await apiRequest('/api/admin/me', okSchema, {
        fetchFn: respond(Response.json({ ok: true })),
      });

      expect(vi.getTimerCount()).toBe(0);
    });
  });

  test('una respuesta que no valida da un error genérico', async () => {
    const error = await failure(respond(Response.json({ ok: 'no' })));

    expect(error).toMatchObject({ kind: 'server' });
  });

  test('la cancelación de quien pide llega hasta el pedido', () => {
    const controller = new AbortController();
    const fetchFn = vi.fn<typeof fetch>(() => new Promise(() => undefined));
    void apiRequest('/api/admin/me', okSchema, { signal: controller.signal, fetchFn });
    const sent = fetchFn.mock.calls[0]?.[1]?.signal;

    expect(sent?.aborted).toBe(false);
    controller.abort();
    expect(sent?.aborted).toBe(true);
  });

  test('si se cancela, deja pasar la cancelación sin convertirla en error de red', async () => {
    const controller = new AbortController();
    controller.abort();
    const abort = new DOMException('Cancelado', 'AbortError');

    await expect(
      apiRequest('/api/admin/me', okSchema, {
        signal: controller.signal,
        fetchFn: () => Promise.reject(abort),
      }),
    ).rejects.toBe(abort);
  });
});
