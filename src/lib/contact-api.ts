import { CONTACT_API_PATH, CONTACT_MESSAGES, type Contact } from '@shared/contact';
import * as z from 'zod';
import { REQUEST_TIMEOUTS_MS } from '@/config';
import { ApiError, apiRequest } from '@/lib/api';

const responseSchema = z.object({ ok: z.literal(true) });

export type SendContact = (contact: Contact) => Promise<void>;

export const sendContact: SendContact = async (contact) => {
  try {
    await apiRequest(CONTACT_API_PATH, responseSchema, {
      method: 'POST',
      body: contact,
      timeoutMs: REQUEST_TIMEOUTS_MS.contact,
    });
  } catch (error) {
    if (error instanceof ApiError && error.kind === 'network') {
      throw new ApiError('network', CONTACT_MESSAGES.envioSinConfirmar);
    }
    throw error;
  }
};
