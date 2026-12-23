import { CONTACT_API_PATH, type Contact } from '@shared/contact';
import * as z from 'zod';
import { apiRequest } from '@/lib/api';

const responseSchema = z.object({ ok: z.literal(true) });

export type SendContact = (contact: Contact) => Promise<void>;

export const sendContact: SendContact = async (contact) => {
  await apiRequest(CONTACT_API_PATH, responseSchema, { method: 'POST', body: contact });
};
