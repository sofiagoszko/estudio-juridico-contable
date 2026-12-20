import { type Content, contentSchema } from '@shared/content/schema';
import { CONTENT_API_PATH } from '@/config';

export async function fetchContent(
  signal: AbortSignal,
  fetchFn: typeof fetch = fetch,
): Promise<Content> {
  const response = await fetchFn(CONTENT_API_PATH, {
    signal,
    headers: { Accept: 'application/json' },
  });
  if (!response.ok) {
    throw new Error(`La API de contenido respondió ${response.status}.`);
  }

  const content = contentSchema.safeParse(await response.json());
  if (!content.success) {
    throw new Error('La API de contenido devolvió un documento inválido.');
  }
  return content.data;
}
