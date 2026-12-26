import { type PublicContent, publicContentSchema } from '@shared/content/schema';
import { CONTENT_API_PATH } from '@/config';
import { apiRequest } from '@/lib/api';

export const fetchContent = (signal: AbortSignal, fetchFn?: typeof fetch): Promise<PublicContent> =>
  apiRequest(CONTENT_API_PATH, publicContentSchema, { signal, fetchFn });
