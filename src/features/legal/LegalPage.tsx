import type { TextoConFormato } from '@shared/content/rich-text';
import { Container } from '@/components/Container';
import { Link } from '@/components/Link';
import { RichText } from '@/components/RichText';
import { HOME_PATH } from '@/features/layout/navigation';

export function LegalPage({ title, text }: { title: string; text: TextoConFormato }) {
  return (
    <article className="pt-header">
      <Container>
        <div className="flex max-w-180 flex-col items-start gap-8 py-section">
          <h1 className="font-serif text-h2 text-night-900">{title}</h1>
          <RichText text={text} />
          <Link variant="action" href={HOME_PATH}>
            Volver al inicio
          </Link>
        </div>
      </Container>
    </article>
  );
}
