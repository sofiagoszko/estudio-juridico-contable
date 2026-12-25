import { type SupportContact, supportContactSchema } from '@shared/support-contact';
import { parseJsonConfig } from './json-config';

export const parseSupportContact = (
  raw: string | undefined,
  onInvalid: () => void,
): SupportContact | null => parseJsonConfig(supportContactSchema, raw, onInvalid);
