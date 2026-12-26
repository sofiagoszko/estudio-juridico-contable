import { lazy, Suspense } from 'react';
import type { PublicContent } from '@shared/content/schema';
import { PublicSite } from '@/app/PublicSite';
import { ADMIN_PATH } from '@/config';
import { AdminLoadingScreen } from '@/features/admin/layout/AdminLoadingScreen';
import { fetchContent } from '@/lib/content-api';

const AdminApp = lazy(() => import('@/features/admin/AdminApp'));

interface AppProps {
  loadContent?: (signal: AbortSignal) => Promise<PublicContent>;
}

export function App({ loadContent = fetchContent }: AppProps) {
  const { pathname } = window.location;

  if (pathname === ADMIN_PATH || pathname.startsWith(`${ADMIN_PATH}/`)) {
    return (
      <Suspense fallback={<AdminLoadingScreen />}>
        <AdminApp />
      </Suspense>
    );
  }

  return <PublicSite loadContent={loadContent} />;
}
