import { type SupportContact, supportContactSchema } from '@shared/support-contact';

export function parseSupportContact(
  raw: string | undefined,
  onInvalid: () => void,
): SupportContact | null {
  let json: unknown;
  try {
    json = JSON.parse(raw ?? '');
  } catch {
    onInvalid();
    return null;
  }

  const contact = supportContactSchema.safeParse(json);
  if (!contact.success) {
    onInvalid();
    return null;
  }
  return contact.data;
}
