import ejemplo from '@shared/content/ejemplo.json';
import { contentSchema } from '@shared/content/schema';
import { HomePage } from '@/features/home/HomePage';
import { PRIVACY_PATH } from '@/features/layout/navigation';
import { SiteLayout } from '@/features/layout/SiteLayout';
import { PrivacyPage } from '@/features/privacy/PrivacyPage';

const content = contentSchema.parse(ejemplo);

export function App() {
  const path = window.location.pathname.replace(/\/$/, '');

  if (path === PRIVACY_PATH) {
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
