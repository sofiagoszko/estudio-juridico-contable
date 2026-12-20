import { NOMBRE_ESTUDIO } from '@shared/sitio';
import { ANCHORS, sectionHref } from '@/features/layout/navigation';

interface LogoProps {
  onClick?: () => void;
}

export function Logo({ onClick }: LogoProps) {
  return (
    <a
      href={sectionHref(ANCHORS.home)}
      onClick={onClick}
      aria-label={`${NOMBRE_ESTUDIO}, ir al inicio`}
      className="flex-none"
    >
      <img src="/logo.webp" alt="" width={137} height={121} className="h-11 w-auto md:h-14" />
    </a>
  );
}
