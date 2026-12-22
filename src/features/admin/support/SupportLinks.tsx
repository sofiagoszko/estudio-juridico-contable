import { buildWhatsappUrl } from '@shared/whatsapp';
import { ButtonLink } from '@/components/ButtonLink';
import { WhatsappIcon } from '@/components/icons';
import { Link } from '@/components/Link';
import { Skeleton, SkeletonBlock } from '@/components/Skeleton';
import { ApiErrorNotice } from '@/features/admin/ApiErrorNotice';
import { useResource } from '@/features/admin/useResource';
import { fetchSupport } from '@/lib/admin-api';

interface SupportLinksProps {
  message: string;
  intro?: string;
}

export function SupportLinks({ message, intro }: SupportLinksProps) {
  const support = useResource(fetchSupport);

  if (support.status === 'loading') {
    return (
      <Skeleton>
        <SkeletonBlock className="h-12 w-60" />
      </Skeleton>
    );
  }
  if (support.status === 'error') {
    return <ApiErrorNotice error={support.error} onRetry={support.reload} />;
  }
  if (!support.data) {
    return <p>Por ahora no hay un contacto de soporte cargado.</p>;
  }

  return (
    <>
      {intro && <p>{intro}</p>}
      <ButtonLink
        href={buildWhatsappUrl(support.data.whatsapp, message)}
        target="_blank"
        rel="noopener noreferrer"
        variant="secondary"
      >
        <WhatsappIcon />
        Escribir por WhatsApp <span className="sr-only">(se abre en otra pestaña)</span>
      </ButtonLink>
      <p>
        O por mail a <Link href={`mailto:${support.data.email}`}>{support.data.email}</Link>.
      </p>
    </>
  );
}
