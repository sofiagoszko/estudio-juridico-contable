import type { ComponentProps } from 'react';
import { buttonClasses, type ButtonLook } from '@/components/button-styles';
import { ProgressIcon } from '@/components/icons';

interface ButtonProps extends ButtonLook, Omit<ComponentProps<'button'>, 'className'> {
  sending?: boolean;
}

export function Button({
  variant,
  size,
  sending = false,
  disabled = false,
  type = 'button',
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      {...rest}
      type={type}
      disabled={disabled || sending}
      className={buttonClasses({ variant, size })}
    >
      {sending ? (
        <>
          <ProgressIcon />
          Enviando…
        </>
      ) : (
        children
      )}
    </button>
  );
}
