import type { ReactNode } from 'react';
import { Container } from '@/components/Container';
import { SectionLabel } from '@/components/SectionLabel';

const TONES = {
  cream: 'bg-cream-50',
  mist: 'bg-mist-100',
};

interface SectionProps {
  id: string;
  title: string;
  description: string;
  label?: string;
  tone?: keyof typeof TONES;
  children?: ReactNode;
}

export function Section({ id, title, description, label, tone = 'cream', children }: SectionProps) {
  const titleId = `${id}-titulo`;

  return (
    <section
      id={id}
      aria-labelledby={titleId}
      className={`scroll-mt-header py-section ${TONES[tone]}`}
    >
      <Container>
        <div className="flex flex-col gap-section-gap">
          <div className="flex max-w-200 flex-col gap-4">
            {label && <SectionLabel>{label}</SectionLabel>}
            <h2 id={titleId} className="font-serif text-h2 text-night-900">
              {title}
            </h2>
            <p className="text-ink-600">{description}</p>
          </div>
          {children}
        </div>
      </Container>
    </section>
  );
}
