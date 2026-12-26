import type { ComponentProps } from 'react';
import { ErrorIcon } from '@/components/icons';

type FieldErrorProps = Omit<ComponentProps<'p'>, 'className'>;

export function FieldError({ children, ...rest }: FieldErrorProps) {
  return (
    <p {...rest} className="field-error">
      <ErrorIcon />
      {children}
    </p>
  );
}
