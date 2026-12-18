import type { Area, Profesional, Servicio } from './content/schema';

const TRATAMIENTOS = /^(?:\p{L}+\.\s*|(?:dra?|cdora?|lic)\s+)+/iu;

export function buildWhatsappUrl(numero: string, mensaje: string): string {
  return `https://wa.me/${numero}?text=${encodeURIComponent(mensaje)}`;
}

export function mensajePorDefecto(
  { nombre }: Pick<Profesional, 'nombre'>,
  servicio?: Pick<Servicio, 'titulo'>,
): string {
  const tema = servicio ? ` sobre ${servicio.titulo.toLowerCase()}` : '';

  return `Hola ${nombreDePila(nombre)}, quiero hacer una consulta${tema}.`;
}

export function profesionalDeArea(profesionales: Profesional[], area: Area): Profesional {
  const profesional = profesionales.find((candidata) => candidata.area === area);

  if (!profesional) {
    throw new Error(`No hay una profesional cargada para el área "${area}".`);
  }
  return profesional;
}

export function whatsappDeProfesional(profesional: Profesional): string {
  return buildWhatsappUrl(profesional.whatsapp, mensajePorDefecto(profesional));
}

export function whatsappDeServicio(
  profesionales: Profesional[],
  area: Area,
  servicio: Servicio,
): string {
  const profesional = profesionalDeArea(profesionales, area);
  const mensajePropio = servicio.mensajeWhatsapp?.trim();

  return buildWhatsappUrl(
    profesional.whatsapp,
    mensajePropio || mensajePorDefecto(profesional, servicio),
  );
}

function nombreDePila(nombre: string): string {
  const [primera] = nombre.trim().replace(TRATAMIENTOS, '').split(/\s+/);

  return primera || nombre;
}
