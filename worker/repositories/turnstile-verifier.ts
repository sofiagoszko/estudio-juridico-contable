import * as z from 'zod';
import { EXTERNAL_TIMEOUT_MS, TURNSTILE_VERIFY_URL } from '../config';

export type VerifyTurnstile = (token: string, remoteIp: string | undefined) => Promise<boolean>;

export class TurnstileError extends Error {
  override readonly name = 'TurnstileError';

  constructor(
    readonly reason: 'config' | 'unreachable',
    readonly status?: number,
  ) {
    super(`No se pudo verificar Turnstile: ${reason}.`);
  }
}

const SECRET_ERRORS = ['missing-input-secret', 'invalid-input-secret'];
const CLOUDFLARE_ERROR = 'internal-error';

const resultSchema = z.object({
  success: z.boolean(),
  'error-codes': z.array(z.string()).default([]),
});

export function createTurnstileVerifier(
  secret: string,
  fetchFn: typeof fetch = fetch,
  timeoutMs = EXTERNAL_TIMEOUT_MS,
): VerifyTurnstile {
  return async (token, remoteIp) => {
    if (!secret) {
      throw new TurnstileError('config');
    }

    const body = new FormData();
    body.append('secret', secret);
    body.append('response', token);
    if (remoteIp) {
      body.append('remoteip', remoteIp);
    }

    let response: Response;
    try {
      response = await fetchFn(TURNSTILE_VERIFY_URL, {
        method: 'POST',
        body,
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch {
      throw new TurnstileError('unreachable');
    }

    const result = resultSchema.safeParse(await response.json().catch(() => null));
    const errors = result.success ? result.data['error-codes'] : [];
    if (errors.some((code) => SECRET_ERRORS.includes(code))) {
      throw new TurnstileError('config', response.status);
    }
    if (!response.ok || !result.success || errors.includes(CLOUDFLARE_ERROR)) {
      throw new TurnstileError('unreachable', response.status);
    }
    return result.data.success;
  };
}
