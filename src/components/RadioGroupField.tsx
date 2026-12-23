import { type ComponentProps, useId } from 'react';
import { FieldError } from '@/components/FieldError';
import { FIELD_LABEL, RequiredMark } from '@/components/FieldFrame';

const RADIO =
  'size-5.5 flex-none cursor-pointer rounded-full accent-night-900 group-aria-invalid:not-focus-visible:outline-2 group-aria-invalid:not-focus-visible:outline-offset-1 group-aria-invalid:outline-error-700';

interface RadioGroupFieldProps extends Omit<
  ComponentProps<'input'>,
  'className' | 'id' | 'type' | 'value'
> {
  legend: string;
  options: readonly { value: string; label: string }[];
  error?: string;
}

// aria-invalid y aria-required van en el grupo: el rol radio no los admite.
export function RadioGroupField({
  legend,
  options,
  error,
  required,
  ...inputProps
}: RadioGroupFieldProps) {
  const errorId = `${useId()}-error`;

  return (
    <fieldset
      role="radiogroup"
      aria-required={required || undefined}
      aria-invalid={error ? true : undefined}
      aria-describedby={error ? errorId : undefined}
      className="group"
    >
      <legend className={FIELD_LABEL}>
        {legend}
        {required && <RequiredMark />}
      </legend>
      <div className="flex flex-wrap gap-x-8">
        {options.map(({ value, label }) => (
          <label
            key={value}
            className="flex min-h-11 cursor-pointer items-center gap-2.5 text-body-sm"
          >
            <input {...inputProps} type="radio" value={value} className={RADIO} />
            {label}
          </label>
        ))}
      </div>
      {error && (
        <div className="mt-1">
          <FieldError id={errorId}>{error}</FieldError>
        </div>
      )}
    </fieldset>
  );
}
