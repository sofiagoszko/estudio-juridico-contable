import * as z from 'zod';
import { contentSchema } from './schema';

export const SECCIONES = [
  'portada',
  'servicios-juridicos',
  'servicios-contables',
  'nosotras',
  'profesionales',
  'contacto-footer',
  'seo',
  'privacidad',
  'aviso-legal',
] as const;

export type Seccion = (typeof SECCIONES)[number];

const { shape } = contentSchema;

export const seccionSchemas = {
  portada: shape.portada,
  'servicios-juridicos': shape.areas.shape.juridica,
  'servicios-contables': shape.areas.shape.contable,
  nosotras: shape.nosotras,
  profesionales: shape.profesionales,
  'contacto-footer': z.object(
    { contacto: shape.contacto, footer: shape.footer },
    { error: 'Falta completar esta sección.' },
  ),
  seo: shape.seo,
  privacidad: shape.privacidad,
  'aviso-legal': shape.avisoLegal,
} satisfies Record<Seccion, z.ZodType>;

export type DatosSecciones = { [S in Seccion]: z.output<(typeof seccionSchemas)[S]> };

export const esSeccion = (valor: string): valor is Seccion =>
  SECCIONES.some((seccion) => seccion === valor);
