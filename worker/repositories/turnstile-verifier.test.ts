import { describe, expect, test } from 'vitest';
import { fetchThatNeverAnswers } from '../test/fetch';
import { createTurnstileVerifier } from './turnstile-verifier';

const verifyWith = (respond: () => Response) =>
  createTurnstileVerifier('secreto', () => Promise.resolve(respond()))('token', undefined);

const failed = (...codes: string[]) => ({ success: false, 'error-codes': codes });

describe('createTurnstileVerifier', () => {
  test('si Cloudflare no responde, corta al vencer el tiempo', async () => {
    const verify = createTurnstileVerifier('secreto', fetchThatNeverAnswers, 20);

    await expect(verify('token', undefined)).rejects.toMatchObject({ reason: 'unreachable' });
  });

  test.each([
    ['vencido o repetido', failed('timeout-or-duplicate')],
    ['inválido', failed('invalid-input-response')],
    ['rechazado sin motivo', { success: false }],
  ])('un token %s no es una falla: da false', async (_case, body) => {
    expect(await verifyWith(() => Response.json(body))).toBe(false);
  });

  test.each([
    ['clave inválida', () => Response.json(failed('invalid-input-secret')), 'config'],
    [
      'clave inválida con estado 400',
      () => Response.json(failed('invalid-input-secret'), { status: 400 }),
      'config',
    ],
    ['error interno', () => Response.json(failed('internal-error')), 'unreachable'],
    ['estado 500', () => new Response('error', { status: 500 }), 'unreachable'],
    ['respuesta que no es JSON', () => new Response('<html>'), 'unreachable'],
  ])('%s: falla con su motivo', async (_case, respond, reason) => {
    await expect(verifyWith(respond)).rejects.toMatchObject({ reason });
  });
});
