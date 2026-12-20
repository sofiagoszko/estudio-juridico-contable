import { env } from 'cloudflare:workers';
import { Hono } from 'hono';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { AppEnv } from '../app-env';
import { badRequest, conflict } from '../models/app-error';
import { errorHandler } from './error-handler';

const unexpected = new Error('laura@example.com no existe');

const app = new Hono<AppEnv>()
  .get('/conocido', () => {
    throw conflict('Otra persona guardó cambios.');
  })
  .get('/campos', () => {
    throw badRequest('Revisá los campos.', [{ path: 'titulo', message: 'Completá el título.' }]);
  })
  .get('/inesperado', () => {
    throw unexpected;
  });
app.onError(errorHandler);

const request = (path: string, ENVIRONMENT: string) =>
  app.request(path, undefined, { ...env, ENVIRONMENT });

const consoleError = vi.spyOn(console, 'error');

beforeEach(() => {
  consoleError.mockImplementation(() => undefined);
});

afterEach(() => {
  consoleError.mockReset();
});

test('un AppError devuelve su código, su estado y su mensaje', async () => {
  const response = await request('/conocido', 'local');

  expect(response.status).toBe(409);
  expect(await response.json()).toEqual({
    error: { code: 'conflict', message: 'Otra persona guardó cambios.' },
  });
  expect(consoleError).not.toHaveBeenCalled();
});

test('un AppError con errores por campo los incluye en la respuesta', async () => {
  const response = await request('/campos', 'production');

  expect(await response.json()).toEqual({
    error: {
      code: 'bad_request',
      message: 'Revisá los campos.',
      fields: [{ path: 'titulo', message: 'Completá el título.' }],
    },
  });
});

test.each(['local', 'production'])(
  'un error no controlado devuelve un 500 genérico en %s',
  async (environment) => {
    const response = await request('/inesperado', environment);

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({
      error: {
        code: 'internal_error',
        message: 'Tuvimos un problema. Probá de nuevo en unos minutos.',
      },
    });
  },
);

test('en local, el error no controlado se ve en la consola', async () => {
  await request('/inesperado', 'local');

  expect(consoleError).toHaveBeenCalledExactlyOnceWith(unexpected);
});

test.each(['production', '', 'Local'])(
  'con ENVIRONMENT "%s", el error no controlado no se registra',
  async (environment) => {
    await request('/inesperado', environment);

    expect(consoleError).not.toHaveBeenCalled();
  },
);
