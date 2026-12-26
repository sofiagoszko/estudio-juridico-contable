import * as z from 'zod';
import { EXTERNAL_TIMEOUT_MS, GMAIL_SEND_URL, GOOGLE_TOKEN_URL } from '../config';
import type { ContactEmail, Mailbox } from '../models/contact-email';
import { buildMime, toBase64Url } from '../models/mime';

export interface EmailSender {
  send(email: ContactEmail): Promise<void>;
}

type DeliveryStage = 'config' | 'token' | 'send';

// Lleva solo la etapa y el estado HTTP: nunca el cuerpo de la respuesta, que puede repetir direcciones.
export class EmailDeliveryError extends Error {
  override readonly name = 'EmailDeliveryError';

  constructor(
    readonly stage: DeliveryStage,
    readonly status?: number,
  ) {
    super(`El envío falló en la etapa ${stage}.`);
  }
}

export interface GmailConfig {
  clientId: string;
  clientSecret: string;
  refreshToken: string;
  sender: Mailbox;
}

const tokenSchema = z.object({ access_token: z.string().min(1) });

export function createGmailSender(
  config: GmailConfig | null,
  fetchFn: typeof fetch = fetch,
  timeoutMs = EXTERNAL_TIMEOUT_MS,
): EmailSender {
  async function accessToken({ clientId, clientSecret, refreshToken }: GmailConfig) {
    const response = await request('token', GOOGLE_TOKEN_URL, {
      method: 'POST',
      body: new URLSearchParams({
        grant_type: 'refresh_token',
        client_id: clientId,
        client_secret: clientSecret,
        refresh_token: refreshToken,
      }),
    });

    const token = tokenSchema.safeParse(await response.json().catch(() => null));
    if (!token.success) {
      throw new EmailDeliveryError('token', response.status);
    }
    return token.data.access_token;
  }

  async function request(stage: DeliveryStage, url: string, init: RequestInit) {
    let response: Response;
    try {
      response = await fetchFn(url, { ...init, signal: AbortSignal.timeout(timeoutMs) });
    } catch {
      throw new EmailDeliveryError(stage);
    }
    if (!response.ok) {
      throw new EmailDeliveryError(stage, response.status);
    }
    return response;
  }

  return {
    async send(email) {
      if (!config) {
        throw new EmailDeliveryError('config');
      }

      const raw = buildMime({ ...email, from: config.sender });
      await request('send', GMAIL_SEND_URL, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${await accessToken(config)}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ raw: toBase64Url(raw) }),
      });
    },
  };
}

export function createFakeSender(write: (line: string) => void = (line) => console.log(line)) {
  const sent: ContactEmail[] = [];

  return {
    sent,
    send(email: ContactEmail): Promise<void> {
      sent.push(email);
      write(JSON.stringify({ event: 'contact_email_fake', area: email.area }));
      return Promise.resolve();
    },
  } satisfies EmailSender & { sent: ContactEmail[] };
}
