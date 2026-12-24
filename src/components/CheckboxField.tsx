import { type ComponentProps, type ReactNode, useId } from 'react';
import { FieldError } from '@/components/FieldError';
import { RequiredMark } from '@/components/FieldFrame';

const CHECKBOX =
  'mt-0.5 size-5.5 flex-none cursor-pointer rounded accent-night-900 aria-invalid:not-focus-visible:outline-2 aria-invalid:not-focus-visible:outline-offset-1 aria-invalid:outline-error-700';

interface CheckboxFieldProps extends Omit<ComponentProps<'input'>, 'className' | 'id' | 'type'> {
  label: ReactNode;
  error?: string;
}

export function CheckboxField({ label, error, required, ...inputProps }: CheckboxFieldProps) {
  const id = useId();
  const errorId = `${id}-error`;

  return (
    <div>
      <div className="flex min-h-11 items-start gap-3">
        <input
          {...inputProps}
          id={id}
          type="checkbox"
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className={CHECKBOX}
        />
        <label htmlFor={id} className="cursor-pointer text-base leading-normal text-ink-900">
          {label}
          {required && <RequiredMark />}
        </label>
      </div>
      {error && (
        <div className="mt-2 ml-8.5">
          <FieldError id={errorId}>{error}</FieldError>
        </div>
      )}
    </div>
  );
}
