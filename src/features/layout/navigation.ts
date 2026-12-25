import type { Area, Content, Servicio } from '@shared/content/schema';

export const ANCHORS = {
  content: 'contenido',
  home: 'inicio',
  juridica: 'juridicos',
  contable: 'contables',
  about: 'nosotros',
  contact: 'contacto',
} as const;

export const HOME_PATH = '/';
export const PRIVACY_PATH = '/privacidad';
export const LEGAL_NOTICE_PATH = '/aviso-legal';

export function sectionHref(anchor: string): string {
  return window.location.pathname === HOME_PATH ? `#${anchor}` : `${HOME_PATH}#${anchor}`;
}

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
