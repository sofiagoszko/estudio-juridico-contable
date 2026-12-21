import { Link } from 'react-router';
import { LINK_STYLES } from '@/components/link-styles';
import { ADMIN_PATH } from '@/config';
import { PageTitle } from '@/features/admin/layout/PageTitle';

export function PendingSection({ title }: { title: string }) {
  return (
    <>
      <PageTitle>{title}</PageTitle>
      <p>Esta parte todavía no se puede editar desde el panel. Va a estar disponible muy pronto.</p>
      <Link to={ADMIN_PATH} className={LINK_STYLES.action}>
        Volver al inicio del panel
      </Link>
    </>
  );
}
