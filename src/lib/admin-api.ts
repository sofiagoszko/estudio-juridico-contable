import { CLAVE_IMAGEN } from '@shared/content/schema';
import { SECCIONES, type Seccion } from '@shared/content/sections';
import type { UsoImagen } from '@shared/media';
import { supportContactSchema } from '@shared/support-contact';
import * as z from 'zod';
import { ADMIN_API_PATH, REQUEST_TIMEOUTS_MS } from '@/config';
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

const uploadSchema = z.object({ clave: z.string().regex(CLAVE_IMAGEN) });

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
  apiRequest(`${ADMIN_API_PATH}/content/${seccion}`, z.object({ data: schema, hash: z.string() }), {
    signal,
  });

export async function saveSection(seccion: Seccion, hash: string, data: unknown): Promise<string> {
  const saved = await apiRequest(`${ADMIN_API_PATH}/content/${seccion}`, hashSchema, {
    method: 'PUT',
    body: { hash, data },
    timeoutMs: REQUEST_TIMEOUTS_MS.save,
  });
  return saved.hash;
}

export async function uploadImage(uso: UsoImagen, image: Blob, signal?: AbortSignal) {
  const query = new URLSearchParams({ uso }).toString();
  const uploaded = await apiRequest(`${ADMIN_API_PATH}/media?${query}`, uploadSchema, {
    method: 'POST',
    body: image,
    signal,
    timeoutMs: REQUEST_TIMEOUTS_MS.upload,
  });
  return uploaded.clave;
}
