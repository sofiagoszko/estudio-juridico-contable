import type { Area, Profesional, Servicio } from '@shared/content/schema';
import { whatsappDeServicio } from '@shared/whatsapp';
import { Card } from '@/components/Card';
import { ArrowIcon, WhatsappIcon } from '@/components/icons';
import { Link } from '@/components/Link';
import { ANCHORS, serviceAnchor } from '@/features/layout/navigation';

interface ServiceCardProps {
  area: Area;
  service: Servicio;
  professionals: Profesional[];
  onLeaveMessage: () => void;
}

export function ServiceCard({ area, service, professionals, onLeaveMessage }: ServiceCardProps) {
  return (
    <Card
      id={serviceAnchor(service)}
      title={service.titulo}
      actions={
        <>
          <Link
            variant="action"
            href={`#${ANCHORS.contact}`}
            onClick={onLeaveMessage}
            aria-label={`Dejar un mensaje sobre ${service.titulo}`}
          >
            Dejar un mensaje
            <ArrowIcon />
          </Link>
          <Link
            variant="action"
            href={whatsappDeServicio(professionals, area, service)}
            aria-label={`Consultar por WhatsApp sobre ${service.titulo}`}
          >
            <WhatsappIcon />
            WhatsApp
          </Link>
        </>
      }
    >
      {service.descripcion}
    </Card>
  );
}
