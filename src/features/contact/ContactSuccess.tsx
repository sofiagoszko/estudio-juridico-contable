import { useEffect, useRef } from 'react';
import type { Profesionales } from '@shared/content/schema';
import { Button } from '@/components/Button';
import { CopyButton } from '@/components/CopyButton';
import { SuccessIcon } from '@/components/icons';
import { Link } from '@/components/Link';
import { CONTACT_AREAS } from '@/config';
import { telHref } from '@/utils/phone';

interface ContactSuccessProps {
  name: string;
  email: string;
  professionals: Profesionales;
  onSendAnother: () => void;
}

export function ContactSuccess({ name, email, professionals, onSendAnother }: ContactSuccessProps) {
  const title = useRef<HTMLHeadingElement>(null);
  const [firstName] = name.split(/\s+/);

  useEffect(() => {
    title.current?.focus();
  }, []);

  return (
    <div className="flex flex-col items-start gap-5 text-night-900">
      <SuccessIcon />
      <h3
        ref={title}
        tabIndex={-1}
        className="font-serif text-3xl leading-[1.2] font-bold text-night-900"
      >
        Recibimos tu consulta
      </h3>
      <p className="text-lead text-ink-900">
        Gracias, {firstName}. Te vamos a responder a <strong>{email}</strong> dentro de las 48 horas
        hábiles.
      </p>
      <p className="text-body-sm text-ink-600">
        Si tu tema es urgente, podés llamarnos directamente:
      </p>
      <ul className="flex w-full flex-col gap-2 rounded bg-mist-100 px-6 py-5">
        {CONTACT_AREAS.map(({ area, title: areaTitle }) => {
          const { telefono } = professionals[area];
          return (
            <li key={area} className="flex flex-wrap items-center gap-x-3 gap-y-1 text-body-sm">
              {areaTitle}:
              <span className="inline-flex items-center">
                <Link variant="contact" href={telHref(telefono)}>
                  <strong>{telefono}</strong>
                </Link>
                <CopyButton
                  value={telefono}
                  description={`teléfono del ${areaTitle.toLowerCase()}`}
                />
              </span>
            </li>
          );
        })}
      </ul>
      <Button variant="secondary" onClick={onSendAnother}>
        Enviar otra consulta
      </Button>
    </div>
  );
}
