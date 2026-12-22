import { type ComponentProps, useId } from 'react';
import { describedBy, FIELD_INPUT, FieldFrame, type FieldMessages } from '@/components/FieldFrame';

interface TextFieldProps extends FieldMessages, Omit<ComponentProps<'input'>, 'className' | 'id'> {
  label: string;
}

export function TextField({ label, help, error, counter, ...rest }: TextFieldProps) {
  const id = useId();

  return (
    <FieldFrame id={id} label={label} help={help} error={error} counter={counter}>
      <input
        {...rest}
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, { help, error, counter })}
        className={`${FIELD_INPUT} min-h-12`}
      />
    </FieldFrame>
  );
}
