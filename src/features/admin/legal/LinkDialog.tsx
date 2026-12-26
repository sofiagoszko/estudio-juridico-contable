import { type SubmitEvent, useId, useState } from 'react';
import { Button } from '@/components/Button';
import { Dialog } from '@/components/Dialog';
import { TextField } from '@/components/TextField';
import { linkHref } from '@/utils/link-href';

interface LinkDialogProps {
  initial: string;
  onConfirm: (href: string) => void;
  onClose: () => void;
}

export function LinkDialog({ initial, onConfirm, onClose }: LinkDialogProps) {
  const formId = useId();
  const [value, setValue] = useState(initial);
  const [error, setError] = useState<string | undefined>();

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    event.stopPropagation();
    const href = linkHref(value);
    if (href) onConfirm(href);
    else {
      setError(
        'Esa dirección no sirve. Escribí una que empiece con https:// o un mail, por ejemplo nombre@correo.com.',
      );
    }
  };

  return (
    <Dialog
      title="Agregar un enlace"
      onClose={onClose}
      actions={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" form={formId}>
            Agregar enlace
          </Button>
        </>
      }
    >
      <form id={formId} noValidate onSubmit={submit}>
        <TextField
          label="Dirección"
          help="Una página que empiece con https:// o un mail."
          data-autofocus
          value={value}
          onChange={(event) => {
            setValue(event.target.value);
            setError(undefined);
          }}
          error={error}
        />
      </form>
    </Dialog>
  );
}
