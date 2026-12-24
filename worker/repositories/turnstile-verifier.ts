import { CONTACT_MESSAGES } from '@shared/contact';
import * as z from 'zod';
import { TURNSTILE_VERIFY_URL } from '../config';
import { badGateway } from '../models/app-error';

export type VerifyTurnstile = (token: string, remoteIp: string | undefined) => Promise<boolean>;

const resultSchema = z.object({ success: z.boolean() });

export function createTurnstileVerifier(
  secret: string,
  fetchFn: typeof fetch = fetch,
): VerifyTurnstile {
  return async (token, remoteIp) => {
    if (!secret) {
      throw badGateway(CONTACT_MESSAGES.envioFallido);
    }

    const body = new FormData();
    body.append('secret', secret);
    body.append('response', token);
    if (remoteIp) {
      body.append('remoteip', remoteIp);
    }

    let response: Response;
    try {
      response = await fetchFn(TURNSTILE_VERIFY_URL, { method: 'POST', body });
    } catch {
      throw badGateway(CONTACT_MESSAGES.envioFallido);
    }
    if (!response.ok) {
      throw badGateway(CONTACT_MESSAGES.envioFallido);
    }

    const result = resultSchema.safeParse(await response.json().catch(() => null));
    return result.success && result.data.success;
  };
}
