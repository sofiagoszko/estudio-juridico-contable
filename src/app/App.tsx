import ejemplo from '@shared/content/ejemplo.json';
import { contentSchema } from '@shared/content/schema';
import { HomePage } from '@/features/home/HomePage';
import { SiteLayout } from '@/features/layout/SiteLayout';

const content = contentSchema.parse(ejemplo);

export function App() {
  return (
    <SiteLayout content={content}>
      <HomePage content={content} />
    </SiteLayout>
  );
}
