import { type Content, contentSchema } from '@shared/content/schema';
import { CONTENT_API_PATH } from '@/config';
import { apiRequest } from '@/lib/api';

export const fetchContent = (signal: AbortSignal, fetchFn?: typeof fetch): Promise<Content> =>
  apiRequest(CONTENT_API_PATH, contentSchema, { signal, fetchFn });
