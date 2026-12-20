import type { Content } from '@shared/content/schema';
import { ContentErrorScreen } from '@/features/content-status/ContentErrorScreen';
import { LoadingScreen } from '@/features/content-status/LoadingScreen';
import { HomePage } from '@/features/home/HomePage';
import { PRIVACY_PATH } from '@/features/layout/navigation';
import { SiteLayout } from '@/features/layout/SiteLayout';
import { PrivacyPage } from '@/features/privacy/PrivacyPage';
import { useContent } from '@/hooks/useContent';
import { fetchContent } from '@/lib/content-api';

interface AppProps {
  loadContent?: (signal: AbortSignal) => Promise<Content>;
}

export function App({ loadContent = fetchContent }: AppProps) {
  const isPrivacy = window.location.pathname.replace(/\/$/, '') === PRIVACY_PATH;
  const result = useContent(loadContent);

  if (result.status === 'loading') {
    return <LoadingScreen privacy={isPrivacy} />;
  }
  if (result.status === 'error') {
    return <ContentErrorScreen onRetry={result.retry} />;
  }

  const { content } = result;

  if (isPrivacy) {
    return (
      <SiteLayout content={content} solidHeader>
        <PrivacyPage privacy={content.privacidad} />
      </SiteLayout>
    );
  }

  return (
    <SiteLayout content={content}>
      <HomePage content={content} />
    </SiteLayout>
  );
}
