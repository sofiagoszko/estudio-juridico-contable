import { SECCIONES } from '@shared/content/sections';
import * as z from 'zod';

export const versionsQuerySchema = z.object({
  seccion: z.enum(SECCIONES, { error: 'Esa sección no existe.' }).optional(),
});

export type VersionsQuery = z.output<typeof versionsQuerySchema>;
