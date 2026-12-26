import { Container } from '@/components/Container';
import { Logo } from '@/features/layout/Logo';

export function StatusHeader({ solid }: { solid: boolean }) {
  const background = solid ? 'border-night-900 bg-night-900' : 'border-white/18 bg-transparent';

  return (
    <header className={`on-night fixed inset-x-0 top-0 z-20 h-header border-b ${background}`}>
      <Container>
        <div className="flex h-header items-center">
          <Logo />
        </div>
      </Container>
    </header>
  );
}
