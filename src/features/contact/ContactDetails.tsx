import type { ReactNode } from 'react';
import type { Profesional } from '@shared/content/schema';
import { profesionalDeArea } from '@shared/whatsapp';
import { Link } from '@/components/Link';
import { CONTACT_AREAS } from '@/config';
import { telHref } from '@/utils/phone';

interface ContactDetailsProps {
  professionals: Profesional[];
  schedule: string;
}

export function ContactDetails({ professionals, schedule }: ContactDetailsProps) {
  return (
    <aside
      aria-label="Otros medios de contacto"
      className="flex min-w-0 flex-[4_1_18.75rem] flex-col gap-7"
    >
      {CONTACT_AREAS.map(({ area, title }) => {
        const { nombre, telefono, email } = profesionalDeArea(professionals, area);

        return (
          <DetailBlock key={area} title={title}>
            <p className="text-body-sm">{nombre}</p>
            <Link variant="contact" href={telHref(telefono)}>
              {telefono}
            </Link>
            <Link variant="contact" href={`mailto:${email}`}>
              {email}
            </Link>
          </DetailBlock>
        );
      })}
      <DetailBlock title="Horario de atención">
        <p className="text-body-sm">{schedule}</p>
      </DetailBlock>
    </aside>
  );
}

function DetailBlock({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex flex-col items-start border-line not-first:border-t not-first:pt-7">
      <h3 className="mb-1.5 font-serif text-xl leading-[1.3] font-bold text-night-900">{title}</h3>
      {children}
    </div>
  );
}
