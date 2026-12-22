import { Button } from '@/components/Button';
import { ButtonLink } from '@/components/ButtonLink';
import { ErrorIcon } from '@/components/icons';
import { ADMIN_PATH } from '@/config';
import type { ApiError } from '@/lib/api';

interface ApiErrorNoticeProps {
  error: ApiError;
  onRetry?: () => void;
}

export function ApiErrorNotice({ error, onRetry }: ApiErrorNoticeProps) {
  if (error.kind === 'session') {
    return (
      <div
        role="alert"
        className="flex flex-col items-start gap-3 rounded border-2 border-error-700 bg-white p-5"
      >
        <p className="flex items-start gap-2 font-semibold text-error-700">
          <ErrorIcon />
          Tu sesión venció
        </p>
        <p>
          Volvé a entrar en otra pestaña. Cuando termines, volvé a esta y probá de nuevo: lo que
          estabas editando sigue acá.
        </p>
        <ButtonLink href={ADMIN_PATH} target="_blank" size="small">
          Volver a entrar <span className="sr-only">(se abre en otra pestaña)</span>
        </ButtonLink>
      </div>
    );
  }

  return (
    <div
      role="alert"
      className="flex flex-col items-start gap-3 rounded border-2 border-error-700 bg-white p-5"
    >
      <p className="flex items-start gap-2 font-semibold text-error-700">
        <ErrorIcon />
        {error.message}
      </p>
      {onRetry && (
        <Button variant="secondary" size="small" onClick={onRetry}>
          Reintentar
        </Button>
      )}
    </div>
  );
}
