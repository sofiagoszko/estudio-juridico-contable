import type { Area, Profesional, Servicio } from '@shared/content/schema';
import { type DatosSecciones, seccionSchemas } from '@shared/content/sections';
import type * as z from 'zod';
import { serviceId } from '@/utils/service-id';

export type AreaValues = DatosSecciones['servicios-juridicos'];

const areaShape = seccionSchemas['servicios-juridicos'].shape;
const serviceShape = areaShape.servicios.element.shape;

const maxOf = (schema: z.ZodString) => schema.maxLength ?? Infinity;

export const LIMITS = {
  areaTitulo: maxOf(areaShape.titulo),
  areaDescripcion: maxOf(areaShape.descripcion),
  notaAbono: maxOf(seccionSchemas['servicios-contables'].shape.notaAbono),
  titulo: maxOf(serviceShape.titulo),
  resumenMenu: maxOf(serviceShape.resumenMenu),
  descripcion: maxOf(serviceShape.descripcion),
  mensajeWhatsapp: maxOf(serviceShape.mensajeWhatsapp.unwrap()),
};

export const counter = (value: string | undefined, max: number) =>
  Number.isFinite(max) ? { length: (value ?? '').length, max } : undefined;

export function withMessages<Values extends { servicios: Servicio[] }>(data: Values): Values {
  return {
    ...data,
    servicios: data.servicios.map((servicio) => ({
      ...servicio,
      mensajeWhatsapp: servicio.mensajeWhatsapp ?? '',
    })),
  };
}

export function emptyService(area: Area, otherIds: readonly string[]): Servicio {
  return {
    id: serviceId(area, '', otherIds),
    titulo: '',
    resumenMenu: '',
    descripcion: '',
    mensajeWhatsapp: '',
  };
}

export const professionalOf = (profesionales: Profesional[] | null, area: Area) =>
  profesionales?.find((profesional) => profesional.area === area) ?? null;
