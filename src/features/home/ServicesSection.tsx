import type { ComponentProps } from 'react';
import type { Area, Content, Profesional, Servicio } from '@shared/content/schema';
import { Section } from '@/components/Section';
import { ServiceCard } from '@/features/home/ServiceCard';
import { ANCHORS } from '@/features/layout/navigation';

interface ServicesSectionProps extends Pick<ComponentProps<typeof Section>, 'tone'> {
  area: Area;
  content: Content['areas'][Area];
  professionals: Profesional[];
  note?: string;
  onLeaveMessage: (area: Area, service: Servicio) => void;
}

export function ServicesSection({
  area,
  content,
  professionals,
  note,
  tone,
  onLeaveMessage,
}: ServicesSectionProps) {
  return (
    <Section
      id={ANCHORS[area]}
      title={content.titulo}
      description={content.descripcion}
      tone={tone}
    >
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,18.75rem),1fr))] gap-6">
        {content.servicios.map((service) => (
          <ServiceCard
            key={service.id}
            area={area}
            service={service}
            professionals={professionals}
            onLeaveMessage={() => onLeaveMessage(area, service)}
          />
        ))}
      </div>
      {note && <p className="max-w-190 text-body-sm text-ink-600">{note}</p>}
    </Section>
  );
}
