import { Link } from 'react-router';
import { LINK_STYLES } from '@/components/link-styles';
import { ADMIN_PATH } from '@/config';
import { PageTitle } from '@/features/admin/layout/PageTitle';
import { ADMIN_LABELS } from '@/features/admin/navigation';

export function NotFoundPage() {
  return (
    <>
      <PageTitle>{ADMIN_LABELS.notFound}</PageTitle>
      <p>La dirección no corresponde a ninguna parte del panel.</p>
      <Link to={ADMIN_PATH} className={LINK_STYLES.action}>
        Volver al inicio del panel
      </Link>
    </>
  );
}
