import { Link } from '@/components/Link';
import { FALLBACK_CONTACT_EMAIL } from '@/config';
import { ErrorScreen } from '@/features/content-status/ErrorScreen';

export function ContentErrorScreen({ onRetry }: { onRetry: () => void }) {
  return (
    <ErrorScreen
      title="No pudimos cargar el sitio"
      message="Puede ser un problema de conexión o una falla momentánea de nuestro lado. Probá de nuevo en unos segundos."
      actionLabel="Reintentar"
      onAction={onRetry}
    >
      <p>
        Si necesitás comunicarte ya, escribinos a{' '}
        <Link href={`mailto:${FALLBACK_CONTACT_EMAIL}`}>{FALLBACK_CONTACT_EMAIL}</Link>.
      </p>
    </ErrorScreen>
  );
}
