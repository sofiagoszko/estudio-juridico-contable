import type { ComponentProps } from 'react';
import { buttonClasses, type ButtonLook } from '@/components/button-styles';

interface ButtonLinkProps extends ButtonLook, Omit<ComponentProps<'a'>, 'className' | 'href'> {
  href: string;
}

export function ButtonLink({ variant, size, children, ...rest }: ButtonLinkProps) {
  return (
    <a {...rest} className={buttonClasses({ variant, size })}>
      {children}
    </a>
  );
}
