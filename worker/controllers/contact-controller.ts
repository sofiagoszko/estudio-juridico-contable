import type { Contact } from '@shared/contact';
import { NOMBRE_ESTUDIO } from '@shared/sitio';
import type { Context } from 'hono';
import type { AppEnv } from '../app-env';
import { createContentRepository } from '../repositories/content-repository';
import {
  createFakeSender,
  createGmailSender,
  type EmailSender,
  type GmailConfig,
} from '../repositories/email-sender';
import { createTurnstileVerifier } from '../repositories/turnstile-verifier';
import { parseContactEmails } from '../services/contact-emails';
import { createContactService } from '../services/contact-service';
import { createContentService } from '../services/content-service';

type ContactContext = Context<AppEnv, string, { out: { json: Contact } }>;

const logError = (c: Context<AppEnv>, fields: Record<string, unknown>) => {
  console.error(JSON.stringify({ requestId: c.get('requestId'), path: c.req.path, ...fields }));
};

function gmailConfig(env: Env): GmailConfig | null {
  const { GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET, GMAIL_REFRESH_TOKEN, GMAIL_SENDER } = env;
  if (!GMAIL_CLIENT_ID || !GMAIL_CLIENT_SECRET || !GMAIL_REFRESH_TOKEN || !GMAIL_SENDER) {
    return null;
  }
  return {
    clientId: GMAIL_CLIENT_ID,
    clientSecret: GMAIL_CLIENT_SECRET,
    refreshToken: GMAIL_REFRESH_TOKEN,
    sender: { email: GMAIL_SENDER, name: NOMBRE_ESTUDIO },
  };
}

function senderFor(env: Env): EmailSender {
  return env.ENVIRONMENT === 'local' && env.DEV_FAKE_EMAIL === 'true'
    ? createFakeSender()
    : createGmailSender(gmailConfig(env));
}

export async function sendContact(c: ContactContext) {
  const service = createContactService({
    verifyTurnstile: createTurnstileVerifier(c.env.TURNSTILE_SECRET_KEY),
    sender: senderFor(c.env),
    destinations: parseContactEmails(c.env.CONTACT_EMAILS, () => {
      logError(c, { errorCode: 'invalid_contact_emails' });
    }),
    legalVersions: () =>
      createContentService(createContentRepository(c.env.CONTENT)).getLegalVersionsOrNull(),
    onFailure: (failure) => {
      logError(c, { ...failure });
    },
  });

  await service.send(c.req.valid('json'), c.req.header('CF-Connecting-IP'));
  c.header('Cache-Control', 'no-store');
  return c.json({ ok: true });
}
