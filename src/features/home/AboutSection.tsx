import type { Content, Profesionales } from '@shared/content/schema';
import { Section } from '@/components/Section';
import { CONTACT_AREAS } from '@/config';
import { ProfessionalCard } from '@/features/home/ProfessionalCard';
import { ANCHORS } from '@/features/layout/navigation';

interface AboutSectionProps {
  about: Content['nosotras'];
  professionals: Profesionales;
}

export function AboutSection({ about, professionals }: AboutSectionProps) {
  return (
    <Section id={ANCHORS.about} label={about.rotulo} title={about.titulo} description={about.texto}>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,26.25rem),1fr))] gap-12">
        {CONTACT_AREAS.map(({ area }) => (
          <ProfessionalCard key={area} professional={professionals[area]} />
        ))}
      </div>
    </Section>
  );
}
