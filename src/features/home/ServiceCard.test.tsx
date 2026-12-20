import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import ejemplo from '@shared/content/ejemplo.json';
import { contentSchema, type Area, type Servicio } from '@shared/content/schema';
import { ServiceCard } from '@/features/home/ServiceCard';

const { profesionales } = contentSchema.parse(ejemplo);

const service: Servicio = {
  id: 'laboral',
  titulo: 'Laboral',
  resumenMenu: 'Despidos',
  descripcion: 'Despidos y liquidaciones.',
};

function whatsappUrl(area: Area, props: Partial<Servicio> = {}) {
  render(
    <ServiceCard
      area={area}
      service={{ ...service, ...props }}
      professionals={profesionales}
      onLeaveMessage={() => {}}
    />,
  );
  const link = screen.getByRole<HTMLAnchorElement>('link', {
    name: 'Consultar por WhatsApp sobre Laboral',
  });
  return new URL(link.href);
}

test.each([
  ['juridica', '5492215550101', 'Hola Laura, quiero hacer una consulta sobre laboral.'],
  ['contable', '5492215550102', 'Hola Carolina, quiero hacer una consulta sobre laboral.'],
] as const)('el WhatsApp del área %s va a su profesional', (area, number, message) => {
  const url = whatsappUrl(area);

  expect(url.origin + url.pathname).toBe(`https://wa.me/${number}`);
  expect(url.searchParams.get('text')).toBe(message);
});

test('usa el mensaje de WhatsApp propio del servicio si lo tiene', () => {
  const url = whatsappUrl('juridica', { mensajeWhatsapp: '¿Qué papeles llevo & cuándo?' });

  expect(url.searchParams.get('text')).toBe('¿Qué papeles llevo & cuándo?');
});
