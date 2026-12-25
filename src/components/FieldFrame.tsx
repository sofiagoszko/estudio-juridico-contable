import type { ReactNode } from 'react';
import { FieldError } from '@/components/FieldError';

export const FIELD_INPUT =
  'block w-full rounded border border-ink-500 bg-white px-3.5 py-2.5 text-base text-ink-900 placeholder:text-ink-600 aria-invalid:border-2 aria-invalid:border-error-700 aria-invalid:px-[13px] aria-invalid:py-[9px]';

export const FIELD_LABEL = 'mb-1.5 text-base font-semibold text-ink-900';

export interface FieldMessages {
  help?: string;
  error?: string;
  counter?: { length: number; max: number };
}

export function describedBy(id: string, { help, error, counter }: FieldMessages) {
  const ids = [help && `${id}-ayuda`, counter && `${id}-contador`, error && `${id}-error`].filter(
    (value): value is string => Boolean(value),
  );
  return ids.length > 0 ? ids.join(' ') : undefined;
}

export function RequiredMark() {
  return <span aria-hidden="true"> *</span>;
}

interface FieldFrameProps extends FieldMessages {
  id: string;
  label: string;
  required?: boolean;
  children: ReactNode;
}

export function FieldFrame({
  id,
  label,
  required = false,
  help,
  error,
  counter,
  children,
}: FieldFrameProps) {
  return (
    <div className="flex flex-col">
      <label htmlFor={id} className={FIELD_LABEL}>
        {label}
        {required && <RequiredMark />}
      </label>
      {children}
      {(help ?? counter) && (
        <div className="mt-1.5 flex flex-wrap justify-between gap-x-6 gap-y-1 text-base text-ink-600">
          {help && <p id={`${id}-ayuda`}>{help}</p>}
          {counter && <Counter id={`${id}-contador`} {...counter} />}
        </div>
      )}
      {error && (
        <div className="mt-2">
          <FieldError id={`${id}-error`}>{error}</FieldError>
        </div>
      )}
    </div>
  );
}

export function Counter({ id, length, max }: { id: string; length: number; max: number }) {
  const extra = length - max;

  return (
    <p id={id} className={`ml-auto ${extra > 0 ? 'font-semibold text-error-700' : ''}`}>
      {length} de {max} caracteres
      {extra > 0 && `: sobran ${extra}`}
    </p>
  );
}
