import type { ComponentProps } from 'react';
import { LINK_STYLES } from '@/components/link-styles';

interface LinkProps extends Omit<ComponentProps<'a'>, 'className' | 'href'> {
  href: string;
  variant?: keyof typeof LINK_STYLES;
}

export function Link({ variant = 'text', children, ...rest }: LinkProps) {
  return (
    <a {...rest} className={LINK_STYLES[variant]}>
      {children}
    </a>
  );
}
