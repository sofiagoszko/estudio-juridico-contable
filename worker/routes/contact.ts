import { contactSchema } from '@shared/contact';
import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import type { AppEnv } from '../app-env';
import { MAX_CONTACT_BYTES } from '../config';
import { sendContact } from '../controllers/contact-controller';
import { requireJson } from '../middlewares/csrf';
import { limitContactAttempts } from '../middlewares/rate-limit';
import { validateJson } from '../middlewares/validate-json';
import { payloadTooLarge } from '../models/app-error';

const contactLimit = bodyLimit({
  maxSize: MAX_CONTACT_BYTES,
  onError: () => {
    throw payloadTooLarge('La consulta es demasiado larga. Acortá el mensaje y probá de nuevo.');
  },
});

export const contact = new Hono<AppEnv>().post(
  '/',
  requireJson,
  contactLimit,
  limitContactAttempts,
  validateJson(contactSchema),
  sendContact,
);
