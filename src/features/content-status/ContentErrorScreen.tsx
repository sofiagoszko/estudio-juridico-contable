import { useEffect, useRef } from 'react';
import { Button } from '@/components/Button';
import { Container } from '@/components/Container';
import { Link } from '@/components/Link';
import { FALLBACK_CONTACT_EMAIL } from '@/config';
import { StatusHeader } from '@/features/content-status/StatusHeader';

export function ContentErrorScreen({ onRetry }: { onRetry: () => void }) {
  const title = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    title.current?.focus();
  }, []);

  return (
    <>
      <StatusHeader solid />
      <main className="pt-header">
        <Container>
          <div className="flex max-w-180 flex-col items-start gap-6 py-section">
            <h1
              ref={title}
              tabIndex={-1}
              className="font-serif text-h2 text-night-900 outline-none"
            >
              No pudimos cargar el sitio
            </h1>
            <p>
              Puede ser un problema de conexión o una falla momentánea de nuestro lado. Probá de
              nuevo en unos segundos.
            </p>
            <Button onClick={onRetry}>Reintentar</Button>
            <p>
              Si necesitás comunicarte ya, escribinos a{' '}
              <Link href={`mailto:${FALLBACK_CONTACT_EMAIL}`}>{FALLBACK_CONTACT_EMAIL}</Link>.
            </p>
          </div>
        </Container>
      </main>
    </>
  );
}
