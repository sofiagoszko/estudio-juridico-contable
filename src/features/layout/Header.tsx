import type { PublicContent } from '@shared/content/schema';
import { Container } from '@/components/Container';
import { HEADER_SOLID_AFTER_PX } from '@/config';
import { DesktopNav } from '@/features/layout/DesktopNav';
import { Logo } from '@/features/layout/Logo';
import { MobileMenu } from '@/features/layout/MobileMenu';
import { serviceGroups } from '@/features/layout/navigation';
import { useScrolled } from '@/hooks/useScrolled';

interface HeaderProps {
  content: Pick<PublicContent, 'areas' | 'profesionales'>;
  solid: boolean;
  menuOpen: boolean;
  onMenuOpenChange: (open: boolean) => void;
}

export function Header({ content, solid, menuOpen, onMenuOpenChange }: HeaderProps) {
  const scrolled = useScrolled(HEADER_SOLID_AFTER_PX);
  const groups = serviceGroups(content.areas);
  const background =
    solid || scrolled || menuOpen
      ? 'border-night-900 bg-night-900'
      : 'border-white/18 bg-transparent';

  return (
    <header
      className={`on-night fixed inset-x-0 top-0 z-20 h-header border-b transition-colors ${background}`}
    >
      <Container>
        <div className="flex h-header items-center justify-between gap-8">
          <Logo onClick={() => onMenuOpenChange(false)} />
          <DesktopNav groups={groups} />
          <MobileMenu
            groups={groups}
            professionals={content.profesionales}
            open={menuOpen}
            onOpenChange={onMenuOpenChange}
          />
        </div>
      </Container>
    </header>
  );
}
