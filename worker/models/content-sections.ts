import type { Content } from '@shared/content/schema';
import type { DatosSecciones } from '@shared/content/sections';

export function toSections(content: Content): DatosSecciones {
  return {
    portada: content.portada,
    'servicios-juridicos': content.areas.juridica,
    'servicios-contables': content.areas.contable,
    nosotras: content.nosotras,
    profesionales: content.profesionales,
    'contacto-pie': { contacto: content.contacto, pie: content.pie },
    seo: content.seo,
    privacidad: content.privacidad,
  };
}

export function toContent(sections: DatosSecciones): Content {
  return {
    portada: sections.portada,
    areas: {
      juridica: sections['servicios-juridicos'],
      contable: sections['servicios-contables'],
    },
    nosotras: sections.nosotras,
    profesionales: sections.profesionales,
    contacto: sections['contacto-pie'].contacto,
    pie: sections['contacto-pie'].pie,
    seo: sections.seo,
    privacidad: sections.privacidad,
  };
}
