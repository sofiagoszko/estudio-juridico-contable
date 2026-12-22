import { Link } from 'react-router';
import { ArrowIcon } from '@/components/icons';
import { ADMIN_SECTIONS, adminSectionPath } from '@/config';
import { useAdminContext } from '@/features/admin/admin-context';
import { ApiErrorNotice } from '@/features/admin/ApiErrorNotice';
import { PageTitle } from '@/features/admin/layout/PageTitle';
import { lastModifiedText } from '@/utils/admin-dates';

export function AdminHome() {
  const { me, summary } = useAdminContext();
  const now = new Date();

  return (
    <>
      <div className="flex flex-col gap-3">
        <PageTitle>
          {me.status === 'loading' ? (
            <>
              <span className="sr-only">Cargando…</span>
              <span aria-hidden="true" className="skeleton h-10 w-56 md:h-12" />
            </>
          ) : (
            greeting(me.status === 'ready' ? me.data.nombre : null)
          )}
        </PageTitle>
        <p className="text-lead text-ink-600">Elegí qué parte del sitio querés cambiar.</p>
      </div>
      {summary.status === 'error' && (
        <ApiErrorNotice error={summary.error} onRetry={summary.reload} />
      )}
      <ul className="overflow-hidden rounded border border-line bg-white">
        {ADMIN_SECTIONS.map(({ seccion, label }) => {
          const meta =
            summary.status === 'ready'
              ? summary.data.find((item) => item.seccion === seccion)
              : null;

          return (
            <li key={seccion} className="border-b border-line-soft last:border-b-0">
              <Link
                to={adminSectionPath(seccion)}
                className="flex min-h-16 items-center justify-between gap-4 px-5 py-3 text-night-900 no-underline transition-colors hover:bg-mist-100 focus-visible:-outline-offset-3"
              >
                <span className="flex flex-col gap-1">
                  <span className="text-ui font-semibold">{label}</span>
                  {summary.status === 'loading' && (
                    <span aria-hidden="true" className="skeleton h-4 w-52" />
                  )}
                  {meta && (
                    <span className="text-ui-sm text-ink-600">
                      {lastModifiedText(meta.updatedAt, meta.updatedBy, now)}
                    </span>
                  )}
                </span>
                <ArrowIcon />
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  );
}

const greeting = (nombre: string | null) => (nombre ? `Hola, ${nombre}` : 'Hola');
