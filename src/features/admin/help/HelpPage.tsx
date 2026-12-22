import { buildWhatsappUrl } from '@shared/whatsapp';
import guide from '../../../../docs/producto.md?raw';
import { ButtonLink } from '@/components/ButtonLink';
import { WhatsappIcon } from '@/components/icons';
import { Link } from '@/components/Link';
import { Markdown } from '@/components/Markdown';
import { ApiErrorNotice } from '@/features/admin/ApiErrorNotice';
import { PageTitle } from '@/features/admin/layout/PageTitle';
import { ADMIN_LABELS } from '@/features/admin/navigation';
import { useResource } from '@/features/admin/useResource';
import { fetchSupport } from '@/lib/admin-api';

const SUPPORT_MESSAGE = 'Hola, necesito ayuda con el panel del sitio.';

export function HelpPage() {
  const support = useResource(fetchSupport);

  return (
    <>
      <PageTitle>{ADMIN_LABELS.help}</PageTitle>
      <Markdown source={guide} />
      <section
        aria-labelledby="ayuda-contacto"
        className="flex flex-col items-start gap-4 rounded border border-line bg-white p-6"
      >
        <h2 id="ayuda-contacto" className="font-serif text-h3 text-night-900">
          ¿Algo no funciona o tenés una duda?
        </h2>
        {support.status === 'loading' && (
          <>
            <p role="status" className="sr-only">
              Cargando…
            </p>
            <span aria-hidden="true" className="skeleton h-12 w-60" />
          </>
        )}
        {support.status === 'error' && (
          <ApiErrorNotice error={support.error} onRetry={support.reload} />
        )}
        {support.status === 'ready' &&
          (support.data ? (
            <>
              <p>Escribile a la desarrolladora del sitio:</p>
              <ButtonLink
                href={buildWhatsappUrl(support.data.whatsapp, SUPPORT_MESSAGE)}
                target="_blank"
                rel="noopener noreferrer"
                variant="secondary"
              >
                <WhatsappIcon />
                Escribir por WhatsApp{' '}
                <span className="sr-only">(se abre en otra pestaña)</span>
              </ButtonLink>
              <p>
                O por mail a{' '}
                <Link href={`mailto:${support.data.email}`}>{support.data.email}</Link>.
              </p>
            </>
          ) : (
            <p>Por ahora no hay un contacto de soporte cargado.</p>
          ))}
      </section>
    </>
  );
}
