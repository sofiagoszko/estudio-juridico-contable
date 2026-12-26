import type { PublicContent } from '@shared/content/schema';
import { ContentErrorScreen } from '@/features/content-status/ContentErrorScreen';
import { LoadingScreen } from '@/features/content-status/LoadingScreen';
import { HomePage } from '@/features/home/HomePage';
import { HOME_PATH, LEGAL_NOTICE_PATH, PRIVACY_PATH } from '@/features/layout/navigation';
import { SiteLayout } from '@/features/layout/SiteLayout';
import { LegalPage } from '@/features/legal/LegalPage';
import { NotFoundPage } from '@/features/not-found/NotFoundPage';
import { useContent } from '@/hooks/useContent';

interface PublicSiteProps {
  loadContent: (signal: AbortSignal) => Promise<PublicContent>;
}

export function PublicSite({ loadContent }: PublicSiteProps) {
  const path = window.location.pathname.replace(/\/$/, '') || HOME_PATH;
  const isHome = path === HOME_PATH;
  const result = useContent(loadContent);

  if (result.status === 'loading') {
    return <LoadingScreen textPage={!isHome} />;
  }
  if (result.status === 'error') {
    return <ContentErrorScreen onRetry={result.retry} />;
  }

  const { content } = result;

  if (isHome) {
    return (
      <SiteLayout content={content}>
        <HomePage content={content} />
      </SiteLayout>
    );
  }

  return (
    <SiteLayout content={content} solidHeader>
      {textPageAt(path, content)}
    </SiteLayout>
  );
}

function textPageAt(path: string, { privacidad, avisoLegal }: PublicContent) {
  switch (path) {
    case PRIVACY_PATH:
      return <LegalPage title="Política de privacidad" text={privacidad.texto} />;
    case LEGAL_NOTICE_PATH:
      return <LegalPage title="Aviso legal" text={avisoLegal.texto} />;
    default:
      return <NotFoundPage />;
  }
}
