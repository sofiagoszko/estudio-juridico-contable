import * as z from 'zod';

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
  method?: 'GET' | 'PUT';
  body?: unknown;
  signal?: AbortSignal;
  fetchFn?: typeof fetch;
}

export async function apiRequest<Schema extends z.ZodType>(
  path: string,
  schema: Schema,
  { method = 'GET', body, signal, fetchFn = fetch }: RequestOptions = {},
): Promise<z.output<Schema>> {
  let response: Response;
  try {
    response = await fetchFn(path, {
      method,
      signal,
      redirect: 'manual',
      credentials: 'same-origin',
      headers: {
        Accept: 'application/json',
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new ApiError('network', NETWORK_MESSAGE);
  }

  if (response.type === 'opaqueredirect' || (response.status >= 300 && response.status < 400)) {
    throw new ApiError('session', SESSION_MESSAGE);
  }
  if (!response.ok) {
    throw await errorFrom(response);
  }

  const parsed = schema.safeParse(await readJson(response));
  if (!parsed.success) {
    throw new ApiError('server', FALLBACK_MESSAGE);
  }
  return parsed.data;
}

async function errorFrom(response: Response): Promise<ApiError> {
  const kind = KIND_BY_STATUS[response.status] ?? 'server';
  const body = errorBodySchema.safeParse(await readJson(response));

  if (!body.success) {
    return new ApiError(kind, kind === 'session' ? SESSION_MESSAGE : FALLBACK_MESSAGE);
  }
  return new ApiError(kind, body.data.error.message, body.data.error.fields);
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return (await response.json()) as unknown;
  } catch {
    return undefined;
  }
}
