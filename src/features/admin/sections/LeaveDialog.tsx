import { Button } from '@/components/Button';
import { Dialog } from '@/components/Dialog';

interface LeaveDialogProps {
  title: string;
  saving: boolean;
  onSave: () => void;
  onDiscard: () => void;
  onStay: () => void;
}

export function LeaveDialog({ title, saving, onSave, onDiscard, onStay }: LeaveDialogProps) {
  return (
    <Dialog
      title="Tenés cambios sin guardar"
      onClose={saving ? () => undefined : onStay}
      actions={
        <>
          <Button
            variant="secondary"
            size="small"
            onClick={onStay}
            disabled={saving}
            data-autofocus
          >
            Seguir editando
          </Button>
          <Button variant="secondary" size="small" onClick={onDiscard} disabled={saving}>
            Descartar
          </Button>
          <Button size="small" onClick={onSave} sending={saving} sendingLabel="Guardando…">
            Guardar
          </Button>
        </>
      }
    >
      <p>Si salís sin guardar, se pierden los cambios que hiciste en {title}.</p>
    </Dialog>
  );
}
