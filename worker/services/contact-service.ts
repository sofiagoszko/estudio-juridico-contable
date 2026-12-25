import { CONTACT_MESSAGES, contactSchema } from '@shared/contact';
import { INVALID_DATA_MESSAGE } from '@shared/validation';
import type { LegalVersions } from '../models/acceptance';
import { badGateway, badRequest } from '../models/app-error';
import { buildContactEmail } from '../models/contact-email';
import { HeaderInjectionError } from '../models/mime';
import { parseOrThrow } from '../models/validation';
import { EmailDeliveryError, type EmailSender } from '../repositories/email-sender';
import { TurnstileError, type VerifyTurnstile } from '../repositories/turnstile-verifier';
import type { ContactEmails } from './contact-emails';

export interface ContactFailure {
  errorCode: string;
  status?: number;
}

interface ContactServiceDeps {
  verifyTurnstile: VerifyTurnstile;
  sender: EmailSender;
  destinations: ContactEmails | null;
  legalVersions: () => Promise<LegalVersions | null>;
  onFailure: (failure: ContactFailure) => void;
  now?: () => Date;
}

export function createContactService({
  verifyTurnstile,
  sender,
  destinations,
  legalVersions,
  onFailure,
  now = () => new Date(),
}: ContactServiceDeps) {
  async function orBadGateway<Result>(run: () => Promise<Result>): Promise<Result> {
    try {
      return await run();
    } catch (error) {
      onFailure(failureOf(error));
      throw badGateway(CONTACT_MESSAGES.envioFallido);
    }
  }

  return {
    async send(input: unknown, remoteIp: string | undefined): Promise<void> {
      const contact = parseOrThrow(contactSchema, input);
      const acceptedAt = now();

      if (!(await orBadGateway(() => verifyTurnstile(contact.turnstileToken, remoteIp)))) {
        throw badRequest(INVALID_DATA_MESSAGE, [
          { path: 'turnstileToken', message: CONTACT_MESSAGES.turnstile },
        ]);
      }
      if (!destinations) {
        throw badGateway(CONTACT_MESSAGES.envioFallido);
      }

      const versions = await legalVersions();
      await orBadGateway(async () =>
        sender.send(
          buildContactEmail(contact, destinations[contact.area], { acceptedAt, versions }),
        ),
      );
    },
  };
}

function failureOf(error: unknown): ContactFailure {
  if (error instanceof TurnstileError) {
    return {
      errorCode: error.reason === 'config' ? 'turnstile_config_failed' : 'turnstile_unreachable',
      status: error.status,
    };
  }
  if (error instanceof EmailDeliveryError) {
    return { errorCode: `email_${error.stage}_failed`, status: error.status };
  }
  if (error instanceof HeaderInjectionError) {
    return { errorCode: 'email_header_rejected' };
  }
  return { errorCode: 'contact_failed' };
}
