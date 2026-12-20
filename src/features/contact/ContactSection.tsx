import { useId } from 'react';
import type { Content, Profesional } from '@shared/content/schema';
import { Link } from '@/components/Link';
import { Section } from '@/components/Section';
import { AREA_OPTIONS } from '@/config';
import type { ContactDraft } from '@/features/contact/contact-draft';
import { ContactDetails } from '@/features/contact/ContactDetails';
import { ANCHORS, PRIVACY_PATH } from '@/features/layout/navigation';

const LABEL = 'mb-1.5 block text-base font-semibold text-ink-900';

interface ContactSectionProps {
  contact: Content['contacto'];
  professionals: Profesional[];
  draft: ContactDraft;
  onDraftChange: (draft: ContactDraft) => void;
}

export function ContactSection({
  contact,
  professionals,
  draft,
  onDraftChange,
}: ContactSectionProps) {
  const messageId = useId();

  return (
    <Section id={ANCHORS.contact} title="Contacto" description={contact.texto} tone="mist">
      <div className="flex flex-wrap items-start gap-12">
        <div className="flex min-w-0 flex-[7_1_32.5rem] flex-col gap-6 rounded border border-line bg-white p-5 md:p-10">
          <fieldset>
            <legend className={LABEL}>Área de consulta</legend>
            <div className="flex flex-wrap gap-x-8">
              {AREA_OPTIONS.map(({ area, label }) => (
                <label
                  key={area}
                  className="flex min-h-11 cursor-pointer items-center gap-2.5 text-body-sm"
                >
                  <input
                    type="radio"
                    name="area"
                    value={area}
                    checked={draft.area === area}
                    onChange={() => onDraftChange({ ...draft, area })}
                    className="size-5.5 flex-none accent-night-900"
                  />
                  {label}
                </label>
              ))}
            </div>
          </fieldset>
          <div>
            <label htmlFor={messageId} className={LABEL}>
              Mensaje
            </label>
            <textarea
              id={messageId}
              name="message"
              rows={6}
              value={draft.message}
              onChange={(event) => onDraftChange({ ...draft, message: event.target.value })}
              className="block w-full resize-y rounded border border-ink-500 bg-white px-3.5 py-2.5 text-base text-ink-900"
            />
          </div>
          <p className="text-base text-ink-600">
            Antes de escribirnos, podés leer la{' '}
            <Link href={PRIVACY_PATH} target="_blank" rel="noopener">
              política de privacidad<span className="sr-only"> (se abre en una pestaña nueva)</span>
            </Link>
            .
          </p>
        </div>
        <ContactDetails professionals={professionals} schedule={contact.horario} />
      </div>
    </Section>
  );
}
