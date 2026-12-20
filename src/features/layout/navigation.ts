import type { Area, Content, Servicio } from '@shared/content/schema';

export const ANCHORS = {
  content: 'contenido',
  home: 'inicio',
  juridica: 'juridicos',
  contable: 'contables',
  about: 'nosotros',
  contact: 'contacto',
} as const;

export interface ServiceGroup {
  area: Area;
  label: string;
  services: Servicio[];
}

export function serviceAnchor({ id }: Pick<Servicio, 'id'>): string {
  return `s-${id}`;
}

export function serviceGroups({ juridica, contable }: Content['areas']): ServiceGroup[] {
  return [
    { area: 'juridica', label: 'Servicios jurídicos', services: juridica.servicios },
    { area: 'contable', label: 'Servicios contables', services: contable.servicios },
  ];
}
