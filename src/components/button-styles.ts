const BASE =
  'inline-flex cursor-pointer items-center justify-center gap-2 rounded border-[1.5px] text-center font-semibold no-underline transition-colors disabled:not-aria-busy:cursor-not-allowed disabled:opacity-85 aria-busy:cursor-progress';

const VARIANTS = {
  primary:
    'border-night-900 bg-night-900 text-white not-disabled:hover:border-accent-600 not-disabled:hover:bg-accent-600',
  secondary: 'border-night-900 bg-white text-night-900 not-disabled:hover:bg-mist-100',
  light:
    'border-white bg-white text-night-900 not-disabled:hover:border-mist-100 not-disabled:hover:bg-mist-100',
  ghost: 'border-white/85 bg-transparent text-white not-disabled:hover:bg-white/12',
};

const SIZES = {
  base: 'min-h-13 px-6 text-ui md:min-h-12',
  small: 'min-h-11 px-4 text-ui-sm',
};

export interface ButtonLook {
  variant?: keyof typeof VARIANTS;
  size?: keyof typeof SIZES;
}

export function buttonClasses({ variant = 'primary', size = 'base' }: ButtonLook): string {
  return `${BASE} ${VARIANTS[variant]} ${SIZES[size]}`;
}
