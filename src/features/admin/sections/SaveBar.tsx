import { useEffect, useRef } from 'react';
import { Button } from '@/components/Button';
import { ErrorIcon } from '@/components/icons';
import { LINK_STYLES } from '@/components/link-styles';
import { ADMIN_PATH } from '@/config';
import type { SaveStatus } from '@/features/admin/sections/useSectionSave';

export const SAVED_MESSAGE =
  'Listo, ya está publicado. Suele verse en segundos, en algunos casos puede tardar hasta dos minutos.';

interface SaveBarProps {
  status: SaveStatus;
  dirty: boolean;
  canSave: boolean;
  focusRequest: number;
  onSave: () => void;
  onCancel: () => void;
  onReload: () => void;
}

export function SaveBar({
  status,
  dirty,
  canSave,
  focusRequest,
  onSave,
  onCancel,
  onReload,
}: SaveBarProps) {
  const messageRef = useRef<HTMLDivElement>(null);
  const saving = status.kind === 'saving';

  useEffect(() => {
    if (focusRequest > 0) messageRef.current?.focus();
  }, [focusRequest]);

  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
      <div ref={messageRef} tabIndex={-1} className="min-w-0 flex-1 basis-64 outline-none">
        {status.kind === 'error' ? (
          <ErrorMessage status={status} onReload={onReload} />
        ) : (
          <p role="status" className="text-ui-sm text-ink-600">
            {statusText(status, dirty)}
          </p>
        )}
      </div>
      <div className="flex flex-wrap gap-3">
        <Button variant="secondary" onClick={onCancel}>
          Cancelar
        </Button>
        <Button onClick={onSave} disabled={!canSave} sending={saving} sendingLabel="Guardando…">
          Guardar
        </Button>
      </div>
    </div>
  );
}

function statusText(status: SaveStatus, dirty: boolean) {
  if (status.kind === 'saving') return 'Guardando…';
  if (status.kind === 'saved' && !dirty) return SAVED_MESSAGE;
  return '';
}

function ErrorMessage({
  status: { error, details },
  onReload,
}: {
  status: Extract<SaveStatus, { kind: 'error' }>;
  onReload: () => void;
}) {
  return (
    <div role="alert" className="flex flex-col items-start gap-2">
      <p className="flex items-start gap-2 text-ui-sm font-semibold text-error-700">
        <ErrorIcon />
        {error.message}
      </p>
      {details.length > 0 && (
        <ul className="list-disc pl-11 text-ui-sm text-error-700">
          {details.map((detail) => (
            <li key={detail}>{detail}</li>
          ))}
        </ul>
      )}
      {error.kind === 'conflict' && (
        <Button variant="secondary" size="small" onClick={onReload}>
          Recargar sección
        </Button>
      )}
      {error.kind === 'session' && (
        <a href={ADMIN_PATH} target="_blank" className={LINK_STYLES.action}>
          Volver a entrar <span className="sr-only">(se abre en otra pestaña)</span>
        </a>
      )}
    </div>
  );
}
