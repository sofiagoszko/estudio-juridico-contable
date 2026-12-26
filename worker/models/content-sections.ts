import type { Content, Profesional, PublicContent } from '@shared/content/schema';
import type { DatosSecciones } from '@shared/content/sections';

export function toSections(content: Content): DatosSecciones {
  return {
    portada: content.portada,
    'servicios-juridicos': content.areas.juridica,
    'servicios-contables': content.areas.contable,
    nosotras: content.nosotras,
    profesionales: content.profesionales,
    'contacto-footer': { contacto: content.contacto, footer: content.footer },
    seo: content.seo,
    privacidad: content.privacidad,
    'aviso-legal': content.avisoLegal,
  };
}

export function toPublicContent(sections: DatosSecciones): PublicContent {
  const { juridica, contable } = sections.profesionales;

  return {
    portada: sections.portada,
    areas: {
      juridica: sections['servicios-juridicos'],
      contable: sections['servicios-contables'],
    },
    nosotras: sections.nosotras,
    profesionales: {
      juridica: toPublicProfessional(juridica),
      contable: toPublicProfessional(contable),
    },
    contacto: sections['contacto-footer'].contacto,
    footer: sections['contacto-footer'].footer,
    seo: sections.seo,
    privacidad: sections.privacidad,
    avisoLegal: sections['aviso-legal'],
  };
}

// Campo por campo, para que un dato nuevo de la ficha no se publique solo.
function toPublicProfessional({
  nombre,
  titulo,
  matriculaOTrayectoria,
  descripcion,
  foto,
  whatsapp,
  email,
}: Profesional): Profesional {
  return { nombre, titulo, matriculaOTrayectoria, descripcion, foto, whatsapp, email };
}
