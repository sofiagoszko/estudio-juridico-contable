import type { Content, Servicio } from '@shared/content/schema';
import { Card } from '@/components/Card';
import { Container } from '@/components/Container';
import { Section } from '@/components/Section';
import { SectionLabel } from '@/components/SectionLabel';
import { ANCHORS, serviceAnchor } from '@/features/layout/navigation';
import { useScrollToInitialAnchor } from '@/hooks/useScrollToInitialAnchor';

export function HomePage({ content }: { content: Content }) {
  const { portada, areas, nosotras, contacto } = content;

  useScrollToInitialAnchor();

  return (
    <>
      <section
        id={ANCHORS.home}
        className="on-night flex min-h-160 scroll-mt-header items-end bg-ink-600 pt-36 pb-section text-white"
      >
        <Container>
          <div className="flex max-w-190 flex-col gap-5">
            <SectionLabel onNight>{portada.rotulo}</SectionLabel>
            <h1 className="text-display font-normal">{portada.titulo}</h1>
            <p className="text-lead">{portada.bajada}</p>
          </div>
        </Container>
      </section>
      <Section
        id={ANCHORS.juridica}
        title={areas.juridica.titulo}
        description={areas.juridica.descripcion}
      >
        <ServiceList services={areas.juridica.servicios} />
      </Section>
      <Section
        id={ANCHORS.contable}
        title={areas.contable.titulo}
        description={areas.contable.descripcion}
        tone="mist"
      >
        <ServiceList services={areas.contable.servicios} />
      </Section>
      <Section
        id={ANCHORS.about}
        label={nosotras.rotulo}
        title={nosotras.titulo}
        description={nosotras.texto}
      />
      <Section id={ANCHORS.contact} title="Contacto" description={contacto.texto} tone="mist" />
    </>
  );
}

function ServiceList({ services }: { services: Servicio[] }) {
  return (
    <div className="flex flex-col gap-6">
      {services.map((service) => (
        <Card key={service.id} id={serviceAnchor(service)} title={service.titulo}>
          {service.descripcion}
        </Card>
      ))}
    </div>
  );
}
