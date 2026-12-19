type ErrorStatus = 400 | 401 | 403 | 404 | 409 | 429 | 500 | 502;

export class AppError extends Error {
  override readonly name = 'AppError';

  constructor(
    readonly code: string,
    readonly status: ErrorStatus,
    message: string,
  ) {
    super(message);
  }
}

export const badRequest = (message = 'La solicitud no es válida.') =>
  new AppError('bad_request', 400, message);

export const unauthorized = (message = 'Tenés que iniciar sesión para continuar.') =>
  new AppError('unauthorized', 401, message);

export const forbidden = (message = 'No tenés permiso para hacer esto.') =>
  new AppError('forbidden', 403, message);

export const notFound = (message = 'No encontramos lo que buscás.') =>
  new AppError('not_found', 404, message);

export const conflict = (
  message = 'Los datos cambiaron mientras los editabas. Recargá la página.',
) => new AppError('conflict', 409, message);

export const tooManyRequests = (message = 'Hiciste demasiados intentos. Probá en unos minutos.') =>
  new AppError('too_many_requests', 429, message);

export const badGateway = (message = 'Un servicio externo no respondió. Probá de nuevo.') =>
  new AppError('bad_gateway', 502, message);

export function toAppError(error: unknown): AppError {
  return error instanceof AppError
    ? error
    : new AppError('internal_error', 500, 'Tuvimos un problema. Probá de nuevo en unos minutos.');
}
