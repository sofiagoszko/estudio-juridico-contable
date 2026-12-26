import { describe, expect, test } from 'vitest';
import {
  AppError,
  badGateway,
  badRequest,
  conflict,
  forbidden,
  notFound,
  payloadTooLarge,
  toAppError,
  tooManyRequests,
  unauthorized,
  unsupportedMediaType,
} from './app-error';

describe('fábricas de AppError', () => {
  test.each([
    { create: badRequest, code: 'bad_request', status: 400 },
    { create: unauthorized, code: 'unauthorized', status: 401 },
    { create: forbidden, code: 'forbidden', status: 403 },
    { create: notFound, code: 'not_found', status: 404 },
    { create: conflict, code: 'conflict', status: 409 },
    { create: payloadTooLarge, code: 'payload_too_large', status: 413 },
    { create: unsupportedMediaType, code: 'unsupported_media_type', status: 415 },
    { create: tooManyRequests, code: 'too_many_requests', status: 429 },
    { create: badGateway, code: 'bad_gateway', status: 502 },
  ])('$code usa el estado $status', ({ create, code, status }) => {
    const error = create();

    expect(error).toBeInstanceOf(AppError);
    expect(error).toMatchObject({ code, status });
    expect(error.message).not.toBe('');
    expect(create('Mensaje propio').message).toBe('Mensaje propio');
  });
});

describe('toAppError', () => {
  test('devuelve el mismo AppError', () => {
    const error = conflict();

    expect(toAppError(error)).toBe(error);
  });

  test.each([new Error('clave-secreta'), 'clave-secreta', undefined])(
    'convierte cualquier otro error en uno genérico',
    (original) => {
      const error = toAppError(original);

      expect(error).toMatchObject({ code: 'internal_error', status: 500 });
      expect(error.message).not.toContain('clave-secreta');
      expect(error.cause).toBeUndefined();
    },
  );
});
