import { NOMBRE_ESTUDIO } from '@shared/sitio';
import { ANCHORS } from '@/features/layout/navigation';

interface LogoProps {
  onClick?: () => void;
}

export function Logo({ onClick }: LogoProps) {
  return (
    <a
      href={`#${ANCHORS.home}`}
      onClick={onClick}
      aria-label={`${NOMBRE_ESTUDIO}, ir al inicio`}
      className="flex min-h-11 flex-none items-center no-underline"
    >
      <span
        aria-hidden="true"
        className="flex h-10 w-32 items-center justify-center border border-white/70 text-[0.8125rem] font-semibold tracking-[0.2em] text-white md:h-12 md:w-40 md:text-sm"
      >
        LOGO
      </span>
    </a>
  );
}
