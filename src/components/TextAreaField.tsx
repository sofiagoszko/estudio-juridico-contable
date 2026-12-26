import { type ComponentProps, useId } from 'react';
import { describedBy, FIELD_INPUT, FieldFrame, type FieldMessages } from '@/components/FieldFrame';

interface TextAreaFieldProps
  extends FieldMessages, Omit<ComponentProps<'textarea'>, 'className' | 'id'> {
  label: string;
}

export function TextAreaField({
  label,
  help,
  error,
  counter,
  required,
  rows = 4,
  ...rest
}: TextAreaFieldProps) {
  const id = useId();

  return (
    <FieldFrame
      id={id}
      label={label}
      required={required}
      help={help}
      error={error}
      counter={counter}
    >
      <textarea
        {...rest}
        id={id}
        required={required}
        rows={rows}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, { help, error, counter })}
        className={`${FIELD_INPUT} resize-y`}
      />
    </FieldFrame>
  );
}
