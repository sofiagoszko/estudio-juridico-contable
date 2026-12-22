import { MAX_SERVICIOS_POR_AREA, type Area, type Profesional } from '@shared/content/schema';
import { useEffect, useRef, useState } from 'react';
import { useFieldArray, useFormContext } from 'react-hook-form';
import { Button } from '@/components/Button';
import { Dialog } from '@/components/Dialog';
import { ErrorIcon } from '@/components/icons';
import { type AreaValues, emptyService } from '@/features/admin/services/service-form';
import {
  displayName,
  type MoveDirection,
  ServiceFields,
} from '@/features/admin/services/ServiceFields';

interface ServiceListProps {
  area: Area;
  profesionales: Profesional[] | null;
}

interface PendingFocus {
  index: number;
  action: 'up' | 'down' | 'title';
}

export function ServiceList({ area, profesionales }: ServiceListProps) {
  const {
    control,
    getValues,
    setFocus,
    formState: { errors },
  } = useFormContext<AreaValues>();
  const { fields, append, remove, move } = useFieldArray({
    control,
    name: 'servicios',
    keyName: 'key',
  });
  const listRef = useRef<HTMLDivElement>(null);
  const [removing, setRemoving] = useState<number | null>(null);
  const [announcement, setAnnouncement] = useState('');
  const pendingFocus = useRef<PendingFocus | null>(null);
  const total = fields.length;
  const canAdd = total < MAX_SERVICIOS_POR_AREA;
  const canRemove = total > 1;
  const listError = errors.servicios?.message ?? errors.servicios?.root?.message;

  useEffect(() => {
    if (!pendingFocus.current) return;
    const { index, action } = pendingFocus.current;
    pendingFocus.current = null;
    if (action === 'title') {
      setFocus(`servicios.${index}.titulo`);
    } else {
      const service = listRef.current?.querySelector(`[data-service="${index}"]`);
      const preferred = service?.querySelector<HTMLButtonElement>(`[data-action="${action}"]`);
      const other = service?.querySelector<HTMLButtonElement>(
        `[data-action="${action === 'up' ? 'down' : 'up'}"]`,
      );
      (preferred && !preferred.disabled ? preferred : other)?.focus();
    }
  });

  const add = () => {
    append(
      emptyService(
        area,
        getValues('servicios').map(({ id }) => id),
      ),
      {
        shouldFocus: false,
      },
    );
    setAnnouncement(`Se agregó un servicio en la posición ${total + 1} de ${total + 1}.`);
    pendingFocus.current = { index: total, action: 'title' };
  };

  const moveService = (index: number, direction: MoveDirection) => {
    const to = direction === 'up' ? index - 1 : index + 1;
    const name = displayName(getValues(`servicios.${index}.titulo`));
    move(index, to);
    setAnnouncement(`«${name}» quedó en la posición ${to + 1} de ${total}.`);
    pendingFocus.current = { index: to, action: direction };
  };

  const confirmRemove = () => {
    if (removing === null) return;
    const name = displayName(getValues(`servicios.${removing}.titulo`));
    remove(removing);
    setAnnouncement(`Se quitó «${name}».`);
    pendingFocus.current = { index: Math.min(removing, total - 2), action: 'title' };
    setRemoving(null);
  };

  return (
    <section aria-labelledby="servicios-titulo" className="flex flex-col gap-5">
      <h2 id="servicios-titulo" className="font-serif text-h3 text-night-900">
        Servicios ({total})
      </h2>
      {listError && (
        <p role="alert" className="flex items-start gap-2 font-medium text-error-700">
          <ErrorIcon />
          {listError}
        </p>
      )}
      <div ref={listRef} className="flex flex-col gap-5">
        {fields.map((field, index) => (
          <ServiceFields
            key={field.key}
            index={index}
            total={total}
            area={area}
            profesionales={profesionales}
            canRemove={canRemove}
            onMove={moveService}
            onRemove={setRemoving}
          />
        ))}
      </div>
      <div className="flex flex-col items-start gap-2">
        <Button variant="secondary" onClick={add} disabled={!canAdd}>
          Agregar servicio
        </Button>
        <p className="text-ui-sm text-ink-600">
          {canAdd
            ? `Cada área admite hasta ${MAX_SERVICIOS_POR_AREA} servicios.`
            : `Ya hay ${MAX_SERVICIOS_POR_AREA} servicios, el máximo por área. Para agregar otro, quitá alguno.`}
          {!canRemove &&
            ' Cada área necesita al menos un servicio, así que el único no se puede quitar.'}
        </p>
      </div>
      <p role="status" className="sr-only">
        {announcement}
      </p>
      {removing !== null && (
        <Dialog
          title={`¿Quitar «${displayName(getValues(`servicios.${removing}.titulo`))}»?`}
          onClose={() => setRemoving(null)}
          actions={
            <>
              <Button
                variant="secondary"
                size="small"
                onClick={() => setRemoving(null)}
                data-autofocus
              >
                Cancelar
              </Button>
              <Button size="small" onClick={confirmRemove}>
                Quitar
              </Button>
            </>
          }
        >
          <p>Se quita de la lista. El sitio no cambia hasta que guardes.</p>
        </Dialog>
      )}
    </section>
  );
}
