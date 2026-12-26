import { type ReactNode, useEffect, useRef } from 'react';
import { Button } from '@/components/Button';
import { Container } from '@/components/Container';
import { StatusHeader } from '@/features/content-status/StatusHeader';

interface ErrorScreenProps {
  title: string;
  message: string;
  actionLabel: string;
  onAction: () => void;
  children?: ReactNode;
}

export function ErrorScreen({ title, message, actionLabel, onAction, children }: ErrorScreenProps) {
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    heading.current?.focus();
  }, []);

  return (
    <>
      <StatusHeader solid />
      <main className="pt-header">
        <Container>
          <div className="flex max-w-180 flex-col items-start gap-6 py-section">
            <h1
              ref={heading}
              tabIndex={-1}
              className="font-serif text-h2 text-night-900 outline-none"
            >
              {title}
            </h1>
            <p>{message}</p>
            <Button onClick={onAction}>{actionLabel}</Button>
            {children}
          </div>
        </Container>
      </main>
    </>
  );
}
