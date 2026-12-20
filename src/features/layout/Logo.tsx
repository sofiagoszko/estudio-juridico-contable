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
      className="flex-none"
    >
      <img
        src="/logo.webp"
        alt=""
        width={180}
        height={180}
        className="size-12 rounded md:size-16"
      />
    </a>
  );
}
