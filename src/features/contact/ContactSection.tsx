import type { Ref } from 'react';
import type { PublicContent } from '@shared/content/schema';
import { Section } from '@/components/Section';
import { ContactDetails } from '@/features/contact/ContactDetails';
import type { ContactFormHandle } from '@/features/contact/ContactForm';
import { LazyContactForm } from '@/features/contact/LazyContactForm';
import { ANCHORS } from '@/features/layout/navigation';

interface ContactSectionProps {
  contact: PublicContent['contacto'];
  professionals: PublicContent['profesionales'];
  formRef?: Ref<ContactFormHandle>;
}

export function ContactSection({ contact, professionals, formRef }: ContactSectionProps) {
  return (
    <Section id={ANCHORS.contact} title="Contacto" description={contact.texto} tone="mist">
      <div className="flex flex-wrap items-start gap-12">
        <div className="min-w-0 flex-[7_1_32.5rem] rounded border border-line bg-white p-5 md:p-10">
          <LazyContactForm ref={formRef} professionals={professionals} />
        </div>
        <ContactDetails professionals={professionals} schedule={contact.horario} />
      </div>
    </Section>
  );
}
