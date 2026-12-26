import type { ErrorHandler } from 'hono';
import type { AppEnv } from '../app-env';
import { AppError, toAppError } from '../models/app-error';

export const errorHandler: ErrorHandler<AppEnv> = (error, c) => {
  if (c.env.ENVIRONMENT === 'local' && !(error instanceof AppError)) {
    console.error(error);
  }

  const { code, status, message, fields } = toAppError(error);
  return c.json({ error: { code, message, fields } }, status);
};
