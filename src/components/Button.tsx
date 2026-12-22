import type { ComponentProps } from 'react';
import { buttonClasses, type ButtonLook } from '@/components/button-styles';
import { ProgressIcon } from '@/components/icons';

interface ButtonProps extends ButtonLook, Omit<ComponentProps<'button'>, 'className'> {
  sending?: boolean;
  sendingLabel?: string;
}

export function Button({
  variant,
  size,
  sending = false,
  sendingLabel = 'Enviando…',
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
      aria-busy={sending || undefined}
      className={buttonClasses({ variant, size })}
    >
      {sending ? (
        <>
          <ProgressIcon />
          {sendingLabel}
        </>
      ) : (
        children
      )}
    </button>
  );
}
