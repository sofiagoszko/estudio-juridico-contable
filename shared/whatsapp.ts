import type { Profesional, Servicio } from './content/schema';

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

export function whatsappDeProfesional(
  profesional: Pick<Profesional, 'nombre' | 'whatsapp'>,
): string {
  return buildWhatsappUrl(profesional.whatsapp, mensajePorDefecto(profesional));
}

export function whatsappDeServicio(
  profesional: Pick<Profesional, 'nombre' | 'whatsapp'>,
  servicio: Pick<Servicio, 'titulo' | 'mensajeWhatsapp'>,
): string {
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
