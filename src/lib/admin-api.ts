import { SECCIONES, type Seccion } from '@shared/content/sections';
import { supportContactSchema } from '@shared/support-contact';
import * as z from 'zod';
import { ADMIN_API_PATH } from '@/config';
import { apiRequest } from '@/lib/api';

const meSchema = z.object({ email: z.string(), nombre: z.string().nullable() });

const summarySchema = z.object({
  secciones: z.array(
    z.object({
      seccion: z.enum(SECCIONES),
      updatedAt: z.string().nullable(),
      updatedBy: z.string().nullable(),
    }),
  ),
});

const supportSchema = z.object({ soporte: supportContactSchema.nullable() });

const hashSchema = z.object({ hash: z.string() });

export type Me = z.infer<typeof meSchema>;
export type SectionSummary = z.infer<typeof summarySchema>['secciones'][number];

export const fetchMe = (signal?: AbortSignal) =>
  apiRequest(`${ADMIN_API_PATH}/me`, meSchema, { signal });

export async function fetchSummary(signal?: AbortSignal): Promise<SectionSummary[]> {
  return (await apiRequest(`${ADMIN_API_PATH}/resumen`, summarySchema, { signal })).secciones;
}

export async function fetchSupport(signal?: AbortSignal) {
  return (await apiRequest(`${ADMIN_API_PATH}/soporte`, supportSchema, { signal })).soporte;
}

export const fetchSection = <Schema extends z.ZodType>(
  seccion: Seccion,
  schema: Schema,
  signal?: AbortSignal,
) =>
  apiRequest(
    `${ADMIN_API_PATH}/content/${seccion}`,
    z.object({ data: schema, hash: z.string() }),
    { signal },
  );

export async function saveSection(seccion: Seccion, hash: string, data: unknown): Promise<string> {
  const saved = await apiRequest(`${ADMIN_API_PATH}/content/${seccion}`, hashSchema, {
    method: 'PUT',
    body: { hash, data },
  });
  return saved.hash;
}
