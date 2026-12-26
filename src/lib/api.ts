import * as z from 'zod';
import { REQUEST_TIMEOUTS_MS } from '@/config';
import { withTimeout } from '@/lib/timeout';

export type ApiErrorKind =
  | 'validation'
  | 'session'
  | 'forbidden'
  | 'not-found'
  | 'conflict'
  | 'too-large'
  | 'network'
  | 'server';

export interface FieldError {
  path: string;
  message: string;
}

// Solo para cuando el Worker no llega a responder
const SESSION_MESSAGE = 'Tu sesión venció. Volvé a entrar para seguir.';
const NETWORK_MESSAGE = 'No pudimos conectarnos. Revisá tu conexión a internet y probá de nuevo.';
const FALLBACK_MESSAGE = 'Tuvimos un problema. Probá de nuevo en unos minutos.';

const KIND_BY_STATUS: Partial<Record<number, ApiErrorKind>> = {
  400: 'validation',
  401: 'session',
  403: 'forbidden',
  404: 'not-found',
  409: 'conflict',
  413: 'too-large',
};

export class ApiError extends Error {
  readonly kind: ApiErrorKind;
  readonly fields: FieldError[];

  constructor(kind: ApiErrorKind, message: string, fields: FieldError[] = []) {
    super(message);
    this.name = 'ApiError';
    this.kind = kind;
    this.fields = fields;
  }
}

export const toApiError = (error: unknown) =>
  error instanceof ApiError ? error : new ApiError('server', FALLBACK_MESSAGE);

const errorBodySchema = z.object({
  error: z.object({
    message: z.string(),
    fields: z.array(z.object({ path: z.string(), message: z.string() })).optional(),
  }),
});

interface RequestOptions {
  method?: 'GET' | 'PUT' | 'POST';
  body?: unknown;
  signal?: AbortSignal;
  timeoutMs?: number;
  fetchFn?: typeof fetch;
}

export async function apiRequest<Schema extends z.ZodType>(
  path: string,
  schema: Schema,
  {
    method = 'GET',
    body,
    signal,
    timeoutMs = REQUEST_TIMEOUTS_MS.read,
    fetchFn = fetch,
  }: RequestOptions = {},
): Promise<z.output<Schema>> {
  let response: Response;
  let text: string;
  try {
    [response, text] = await withTimeout(timeoutMs, signal, async (requestSignal) => {
      const received = await fetchFn(path, {
        method,
        signal: requestSignal,
        redirect: 'manual',
        credentials: 'same-origin',
        headers: { Accept: 'application/json', ...contentTypeOf(body) },
        body: bodyOf(body),
      });
      return [received, await received.text()];
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new ApiError('network', NETWORK_MESSAGE);
  }

  if (response.type === 'opaqueredirect' || (response.status >= 300 && response.status < 400)) {
    throw new ApiError('session', SESSION_MESSAGE);
  }
  if (!response.ok) {
    throw errorFrom(response.status, text);
  }

  const parsed = schema.safeParse(parseJson(text));
  if (!parsed.success) {
    throw new ApiError('server', FALLBACK_MESSAGE);
  }
  return parsed.data;
}

function contentTypeOf(body: unknown): Record<string, string> {
  if (body === undefined) return {};
  return { 'Content-Type': body instanceof Blob ? body.type : 'application/json' };
}

const bodyOf = (body: unknown) =>
  body === undefined || body instanceof Blob ? body : JSON.stringify(body);

function errorFrom(status: number, text: string): ApiError {
  const kind = KIND_BY_STATUS[status] ?? 'server';
  const body = errorBodySchema.safeParse(parseJson(text));

  if (!body.success) {
    return new ApiError(kind, kind === 'session' ? SESSION_MESSAGE : FALLBACK_MESSAGE);
  }
  return new ApiError(kind, body.data.error.message, body.data.error.fields);
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}
