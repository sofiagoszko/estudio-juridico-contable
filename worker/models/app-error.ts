type ErrorStatus = 400 | 401 | 403 | 404 | 409 | 413 | 415 | 429 | 500 | 502;

export interface FieldError {
  path: string;
  message: string;
}

export class AppError extends Error {
  override readonly name = 'AppError';

  constructor(
    readonly code: string,
    readonly status: ErrorStatus,
    message: string,
    readonly fields?: FieldError[],
  ) {
    super(message);
  }
}

export const badRequest = (message = 'La solicitud no es válida.', fields?: FieldError[]) =>
  new AppError('bad_request', 400, message, fields);

export const unauthorized = (message = 'Tenés que iniciar sesión para continuar.') =>
  new AppError('unauthorized', 401, message);

export const forbidden = (message = 'No tenés permiso para hacer esto.') =>
  new AppError('forbidden', 403, message);

export const notFound = (message = 'No encontramos lo que buscás.') =>
  new AppError('not_found', 404, message);

export const conflict = (
  message = 'Los datos cambiaron mientras los editabas. Recargá la página.',
) => new AppError('conflict', 409, message);

export const payloadTooLarge = (message = 'Los datos enviados son demasiado grandes.') =>
  new AppError('payload_too_large', 413, message);

export const unsupportedMediaType = (message = 'El formato de los datos no es válido.') =>
  new AppError('unsupported_media_type', 415, message);

export const tooManyRequests = (message = 'Hiciste demasiados intentos. Probá en unos minutos.') =>
  new AppError('too_many_requests', 429, message);

export const badGateway = (message = 'Un servicio externo no respondió. Probá de nuevo.') =>
  new AppError('bad_gateway', 502, message);

const INTERNAL_MESSAGE = 'Tuvimos un problema. Probá de nuevo en unos minutos.';

export const incompleteContent = () => new AppError('content_incomplete', 500, INTERNAL_MESSAGE);

export function toAppError(error: unknown): AppError {
  return error instanceof AppError ? error : new AppError('internal_error', 500, INTERNAL_MESSAGE);
}
