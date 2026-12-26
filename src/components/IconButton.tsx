import { type ComponentProps, type ReactNode, useState } from 'react';
import { useEscapeKey } from '@/hooks/useEscapeKey';

const TONES = {
  default: 'text-night-900',
  danger: 'text-error-700',
};

type IconTone = keyof typeof TONES;

export function iconButtonClasses(tone: IconTone = 'default'): string {
  return `inline-flex size-11 cursor-pointer items-center justify-center rounded transition-colors not-disabled:hover:bg-mist-100 disabled:cursor-not-allowed disabled:opacity-40 ${TONES[tone]}`;
}

interface IconTooltipProps {
  tooltip: string;
  children: ReactNode;
}

export function IconTooltip({ tooltip, children }: IconTooltipProps) {
  const [hovered, setHovered] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const open = hovered && !dismissed;

  useEscapeKey(open, () => setDismissed(true));

  return (
    <span
      className="relative inline-flex"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => {
        setHovered(false);
        setDismissed(false);
      }}
    >
      {children}
      {open && (
        <span
          aria-hidden="true"
          className="absolute bottom-full left-1/2 z-20 -translate-x-1/2 pb-1.5"
        >
          <span className="block rounded bg-night-900 px-2 py-1 text-ui-sm whitespace-nowrap text-white">
            {tooltip}
          </span>
        </span>
      )}
    </span>
  );
}

interface IconButtonProps extends Omit<ComponentProps<'button'>, 'className' | 'children'> {
  icon: ReactNode;
  tooltip: string;
  label: string;
  tone?: IconTone;
}

export function IconButton({
  icon,
  tooltip,
  label,
  tone,
  type = 'button',
  ...rest
}: IconButtonProps) {
  return (
    <IconTooltip tooltip={tooltip}>
      <button {...rest} type={type} className={iconButtonClasses(tone)}>
        {icon}
        <span className="sr-only">{label}</span>
      </button>
    </IconTooltip>
  );
}
