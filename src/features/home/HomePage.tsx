import { useState } from 'react';
import type { Area, Content, Servicio } from '@shared/content/schema';
import { Section } from '@/components/Section';
import { draftForService, EMPTY_DRAFT } from '@/features/contact/contact-draft';
import { ContactSection } from '@/features/contact/ContactSection';
import { Hero } from '@/features/home/Hero';
import { ServicesSection } from '@/features/home/ServicesSection';
import { ANCHORS } from '@/features/layout/navigation';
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
        professionals={profesionales}
        onLeaveMessage={handleLeaveMessage}
      />
      <ServicesSection
        area="contable"
        content={areas.contable}
        professionals={profesionales}
        note={areas.contable.notaAbono}
        tone="mist"
        onLeaveMessage={handleLeaveMessage}
      />
      <Section
        id={ANCHORS.about}
        label={nosotras.rotulo}
        title={nosotras.titulo}
        description={nosotras.texto}
      />
      <ContactSection contact={contacto} draft={draft} onDraftChange={setDraft} />
    </>
  );
}
