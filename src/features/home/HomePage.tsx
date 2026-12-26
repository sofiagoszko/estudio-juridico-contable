import { useRef } from 'react';
import type { Area, PublicContent, Servicio } from '@shared/content/schema';
import type { ContactFormHandle } from '@/features/contact/ContactForm';
import { ContactSection } from '@/features/contact/ContactSection';
import { AboutSection } from '@/features/home/AboutSection';
import { Hero } from '@/features/home/Hero';
import { ServicesSection } from '@/features/home/ServicesSection';
import { useScrollToInitialAnchor } from '@/hooks/useScrollToInitialAnchor';

export function HomePage({ content }: { content: PublicContent }) {
  const { portada, areas, nosotras, profesionales, contacto } = content;
  const contactForm = useRef<ContactFormHandle>(null);

  useScrollToInitialAnchor();

  const handleLeaveMessage = (area: Area, service: Servicio) => {
    contactForm.current?.applyService(area, service);
  };

  return (
    <>
      <Hero hero={portada} />
      <ServicesSection
        area="juridica"
        content={areas.juridica}
        professional={profesionales.juridica}
        onLeaveMessage={handleLeaveMessage}
      />
      <ServicesSection
        area="contable"
        content={areas.contable}
        professional={profesionales.contable}
        note={areas.contable.notaAbono}
        tone="mist"
        onLeaveMessage={handleLeaveMessage}
      />
      <AboutSection about={nosotras} professionals={profesionales} />
      <ContactSection contact={contacto} professionals={profesionales} formRef={contactForm} />
    </>
  );
}
