import type { ReactNode } from 'react';
import type { Content } from '@shared/content/schema';
import { NOMBRE_ESTUDIO } from '@shared/sitio';
import { profesionalDeArea } from '@shared/whatsapp';
import { Container } from '@/components/Container';
import { Link } from '@/components/Link';
import { CONTACT_AREAS } from '@/config';
import { Logo } from '@/features/layout/Logo';
import { ANCHORS, PRIVACY_PATH, sectionHref, serviceGroups } from '@/features/layout/navigation';
import { telHref } from '@/utils/phone';

interface FooterProps {
  content: Pick<Content, 'areas' | 'profesionales' | 'pie'>;
  inert: boolean;
}

export function Footer({ content, inert }: FooterProps) {
  const contacts = CONTACT_AREAS.map(({ area, shortLabel }) => ({
    shortLabel,
    ...profesionalDeArea(content.profesionales, area),
  }));

  return (
    <footer inert={inert} className="on-night bg-night-900 pt-18 pb-8 text-white">
      <Container>
        <div className="flex flex-col gap-12">
          <div className="grid gap-x-8 gap-y-10 min-[32.5rem]:grid-cols-2 min-[66rem]:grid-cols-[13fr_9fr_13fr_12fr] min-[66rem]:gap-12">
            <div className="col-span-full flex min-w-0 flex-col items-start gap-5 min-[66rem]:col-span-1">
              <Logo />
              <p className="max-w-75 text-base text-onnight-muted">{content.pie.descripcion}</p>
            </div>
            <nav aria-label="Secciones" className="flex min-w-0 flex-col items-start">
              <FooterTitle>Secciones</FooterTitle>
              {serviceGroups(content.areas).map(({ area, label }) => (
                <Link key={area} variant="footer" href={sectionHref(ANCHORS[area])}>
                  {label}
                </Link>
              ))}
              <Link variant="footer" href={sectionHref(ANCHORS.about)}>
                Sobre nosotras
              </Link>
              <Link variant="footer" href={sectionHref(ANCHORS.contact)}>
                Contacto
              </Link>
            </nav>
            <div className="flex min-w-0 flex-col items-start">
              <FooterTitle>Contacto</FooterTitle>
              {contacts.map(({ id, shortLabel, telefono }) => (
                <p key={id} className="text-base">
                  {shortLabel}:{' '}
                  <Link variant="footer" href={telHref(telefono)}>
                    {telefono}
                  </Link>
                </p>
              ))}
              {contacts.map(({ id, email }) => (
                <Link key={id} variant="footer" href={`mailto:${email}`}>
                  {email}
                </Link>
              ))}
            </div>
            <div className="col-span-full flex min-w-0 flex-col items-start min-[66rem]:col-span-1">
              <FooterTitle>Legal</FooterTitle>
              <Link variant="footer" href={PRIVACY_PATH}>
                <span className="underline underline-offset-3">Política de privacidad</span>
              </Link>
              <p className="text-ui-sm leading-[1.55] text-onnight-muted">
                Tus datos se tratan según la Ley 25.326. La Agencia de Acceso a la Información
                Pública es el órgano de control de esa ley.
              </p>
            </div>
          </div>
          <p className="border-t border-white/25 pt-6 text-ui-sm leading-[1.55] text-onnight-muted">
            © {new Date().getFullYear()} {NOMBRE_ESTUDIO}. Todos los derechos reservados.
          </p>
        </div>
      </Container>
    </footer>
  );
}

function FooterTitle({ children }: { children: ReactNode }) {
  return (
    <h2 className="mb-1.5 text-ui-sm font-semibold tracking-widest text-onnight-muted uppercase">
      {children}
    </h2>
  );
}
