import { CONTACT_MESSAGES, contactSchema } from '@shared/contact';
import { INVALID_DATA_MESSAGE } from '@shared/validation';
import { badGateway, badRequest } from '../models/app-error';
import { buildContactEmail } from '../models/contact-email';
import { HeaderInjectionError } from '../models/mime';
import { parseOrThrow } from '../models/validation';
import { EmailDeliveryError, type EmailSender } from '../repositories/email-sender';
import type { VerifyTurnstile } from '../repositories/turnstile-verifier';
import type { ContactEmails } from './contact-emails';

export interface DeliveryFailure {
  errorCode: string;
  status?: number;
}

interface ContactServiceDeps {
  verifyTurnstile: VerifyTurnstile;
  sender: EmailSender;
  destinations: ContactEmails | null;
  onDeliveryFailure: (failure: DeliveryFailure) => void;
}

export function createContactService({
  verifyTurnstile,
  sender,
  destinations,
  onDeliveryFailure,
}: ContactServiceDeps) {
  return {
    async send(input: unknown, remoteIp: string | undefined): Promise<void> {
      const contact = parseOrThrow(contactSchema, input);

      if (!(await verifyTurnstile(contact.turnstileToken, remoteIp))) {
        throw badRequest(INVALID_DATA_MESSAGE, [
          { path: 'turnstileToken', message: CONTACT_MESSAGES.turnstile },
        ]);
      }
      if (!destinations) {
        throw badGateway(CONTACT_MESSAGES.envioFallido);
      }

      try {
        await sender.send(buildContactEmail(contact, destinations[contact.area]));
      } catch (error) {
        onDeliveryFailure(failureOf(error));
        throw badGateway(CONTACT_MESSAGES.envioFallido);
      }
    },
  };
}

function failureOf(error: unknown): DeliveryFailure {
  if (error instanceof EmailDeliveryError) {
    return { errorCode: `email_${error.stage}_failed`, status: error.status };
  }
  if (error instanceof HeaderInjectionError) {
    return { errorCode: 'email_header_rejected' };
  }
  return { errorCode: 'email_send_failed' };
}
