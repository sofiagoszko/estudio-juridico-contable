import { useState } from 'react';
import type { Area, Content, Servicio } from '@shared/content/schema';
import { draftForService, EMPTY_DRAFT } from '@/features/contact/contact-draft';
import { ContactSection } from '@/features/contact/ContactSection';
import { AboutSection } from '@/features/home/AboutSection';
import { Hero } from '@/features/home/Hero';
import { ServicesSection } from '@/features/home/ServicesSection';
import { useScrollToInitialAnchor } from '@/hooks/useScrollToInitialAnchor';

export function HomePage({ content }: { content: Content }) {
  const { portada, areas, nosotras, profesionales, contacto } = content;
  const [draft, setDraft] = useState(EMPTY_DRAFT);

  useScrollToInitialAnchor();

  const handleLeaveMessage = (area: Area, service: Servicio) =>
    setDraft((current) => draftForService(current, area, service));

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
      <ContactSection
        contact={contacto}
        professionals={profesionales}
        draft={draft}
        onDraftChange={setDraft}
      />
    </>
  );
}
