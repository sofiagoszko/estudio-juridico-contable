/* eslint-disable jsx-a11y/no-redundant-roles, jsx-a11y/no-interactive-element-to-noninteractive-role -- en el celular las filas se apilan con display: block, y Safari pierde la semántica de tabla si no se repiten los roles */
import { MAX_SERVICIOS_POR_AREA } from '@shared/content/schema';
import type { DatosSecciones } from '@shared/content/sections';
import { useEffect, useRef, useState } from 'react';
import { useFieldArray, useFormContext, useWatch } from 'react-hook-form';
import { Link, useLocation, useNavigate } from 'react-router';
import { Button } from '@/components/Button';
import { Dialog } from '@/components/Dialog';
import { IconButton, iconButtonClasses, IconTooltip } from '@/components/IconButton';
import {
  ArrowDownIcon,
  ArrowUpIcon,
  EditIcon,
  ErrorIcon,
  PlusIcon,
  TrashIcon,
} from '@/components/icons';
import { TextAreaField } from '@/components/TextAreaField';
import { TextField } from '@/components/TextField';
import { counter } from '@/features/admin/sections/field-limits';
import { useSaveStatus } from '@/features/admin/sections/useSectionSave';
import {
  displayName,
  emptyService,
  LIMITS,
  returnedFrom,
  servicePath,
  useServicesContext,
} from '@/features/admin/services/service-form';
import { serviceAnchor } from '@/features/layout/navigation';

type ListValues = DatosSecciones['servicios-contables'];
type RowAction = 'edit' | 'up' | 'down' | 'remove';

const AREA_FIELDS = ['titulo', 'descripcion', 'notaAbono'] as const;

const FALLBACK: Record<RowAction, RowAction> = {
  edit: 'edit',
  up: 'down',
  down: 'up',
  remove: 'edit',
};

interface PendingFocus {
  index: number;
  action: RowAction;
}

export function ServiceList() {
  const { area, basePath } = useServicesContext();
  const {
    control,
    getValues,
    getFieldState,
    setFocus,
    formState: { errors },
  } = useFormContext<ListValues>();
  const { fields, append, remove, move } = useFieldArray({
    control,
    name: 'servicios',
    keyName: 'key',
  });
  const servicios = useWatch({ control, name: 'servicios' });
  const navigate = useNavigate();
  const location = useLocation();
  const [returned] = useState(() => returnedFrom(location.state));
  const status = useSaveStatus();
  const lastStatus = useRef(status);
  const tableRef = useRef<HTMLTableElement>(null);
  const [removing, setRemoving] = useState<number | null>(null);
  const [announcement, setAnnouncement] = useState('');
  const pendingFocus = useRef<PendingFocus | null>(null);
  const total = fields.length;
  const canAdd = total < MAX_SERVICIOS_POR_AREA;
  const canRemove = total > 1;
  const listError = errors.servicios?.message ?? errors.servicios?.root?.message;

  const rowAction = (index: number, action: RowAction) =>
    tableRef.current?.querySelector<HTMLElement>(
      `[data-service="${index}"] [data-action="${action}"]`,
    );

  useEffect(() => {
    if (!pendingFocus.current) return;
    const { index, action } = pendingFocus.current;
    pendingFocus.current = null;
    const preferred = rowAction(index, action);
    (preferred && !preferred.matches(':disabled')
      ? preferred
      : rowAction(index, FALLBACK[action])
    )?.focus();
  });

  useEffect(() => {
    if (status === lastStatus.current) return;
    lastStatus.current = status;
    if (status.kind !== 'error' || status.error.kind !== 'validation') return;
    const areaField = AREA_FIELDS.find((name) => getFieldState(name).invalid);
    if (areaField) {
      setFocus(areaField);
      return;
    }
    const firstWithErrors = getValues('servicios').findIndex((_, index) =>
      Boolean(errors.servicios?.[index]),
    );
    if (firstWithErrors !== -1) rowAction(firstWithErrors, 'edit')?.focus();
  }, [status, errors, getFieldState, getValues, setFocus]);

  const add = () => {
    const servicio = emptyService(
      area,
      getValues('servicios').map(({ id }) => id),
    );
    append(servicio, { shouldFocus: false });
    void navigate(servicePath(basePath, servicio.id));
  };

  const moveService = (index: number, direction: 'up' | 'down') => {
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
    setAnnouncement(`Se eliminó «${name}».`);
    pendingFocus.current = { index: Math.min(removing, total - 2), action: 'remove' };
    setRemoving(null);
  };

  return (
    <>
      <AreaFields />
      {area === 'contable' && <NotaAbonoField />}
      <section aria-labelledby="servicios-titulo" className="flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
          <h2 id="servicios-titulo" className="font-serif text-h3 text-night-900">
            Servicios ({total})
          </h2>
          <button
            type="button"
            onClick={add}
            disabled={!canAdd}
            className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 text-ui font-semibold text-night-900 transition-colors not-disabled:hover:text-accent-600 disabled:cursor-not-allowed disabled:text-ink-600"
          >
            Agregar <span className="sr-only">servicio</span>
            <PlusIcon />
          </button>
        </div>
        {listError && (
          <p role="alert" className="flex items-start gap-2 font-medium text-error-700">
            <ErrorIcon />
            {listError}
          </p>
        )}
        <div className="rounded border border-line bg-white">
          <table ref={tableRef} role="table" className="w-full border-collapse max-sm:block">
            <caption className="sr-only">
              Servicios, en el orden en que aparecen en el sitio
            </caption>
            <thead role="rowgroup" className="max-sm:sr-only">
              <tr role="row" className="border-b border-line text-left text-ui-sm text-ink-600">
                <th role="columnheader" scope="col" className="px-4 py-3 font-semibold">
                  Servicio
                </th>
                <th role="columnheader" scope="col" className="px-4 py-3 font-semibold">
                  Enlace
                </th>
                <th role="columnheader" scope="col" className="w-px px-4 py-3 font-semibold">
                  Acciones
                </th>
              </tr>
            </thead>
            <tbody role="rowgroup" className="max-sm:block">
              {fields.map((field, index) => {
                const servicio = servicios.at(index) ?? field;
                const name = displayName(servicio.titulo);
                return (
                  <tr
                    key={field.key}
                    role="row"
                    data-service={index}
                    className="border-b border-line-soft last:border-b-0 max-sm:flex max-sm:flex-col max-sm:gap-1 max-sm:p-4"
                  >
                    <th
                      role="rowheader"
                      scope="row"
                      className="px-4 py-3 text-left align-top text-ui font-semibold text-night-900 max-sm:block max-sm:p-0"
                    >
                      {name}
                      {errors.servicios?.[index] && (
                        <>
                          {' '}
                          <span className="mt-1 flex items-start gap-2 text-ui-sm text-error-700">
                            <ErrorIcon />
                            Tiene datos que corregir
                          </span>
                        </>
                      )}
                    </th>
                    <td
                      role="cell"
                      className="px-4 py-3 align-top text-ui-sm wrap-anywhere text-ink-600 max-sm:block max-sm:p-0"
                    >
                      /#{serviceAnchor(servicio)}
                    </td>
                    <td role="cell" className="px-2 py-1.5 align-top max-sm:block max-sm:p-0">
                      <div className="flex gap-3 max-sm:-ml-2.5">
                        <IconTooltip tooltip="Editar">
                          <Link
                            to={servicePath(basePath, servicio.id)}
                            data-action="edit"
                            data-page-focus={returned === index || undefined}
                            className={iconButtonClasses()}
                          >
                            <EditIcon />
                            <span className="sr-only">Editar {name}</span>
                          </Link>
                        </IconTooltip>
                        <IconButton
                          icon={<ArrowUpIcon />}
                          tooltip="Subir"
                          label={`Subir ${name}`}
                          data-action="up"
                          disabled={index === 0}
                          onClick={() => moveService(index, 'up')}
                        />
                        <IconButton
                          icon={<ArrowDownIcon />}
                          tooltip="Bajar"
                          label={`Bajar ${name}`}
                          data-action="down"
                          disabled={index === total - 1}
                          onClick={() => moveService(index, 'down')}
                        />
                        <IconButton
                          icon={<TrashIcon />}
                          tooltip="Eliminar"
                          label={`Eliminar ${name}`}
                          tone="danger"
                          data-action="remove"
                          disabled={!canRemove}
                          onClick={() => setRemoving(index)}
                        />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="text-ui-sm text-ink-600">
          {canAdd
            ? `Cada área admite hasta ${MAX_SERVICIOS_POR_AREA} servicios.`
            : `Ya hay ${MAX_SERVICIOS_POR_AREA} servicios, el máximo por área. Para agregar otro, eliminá alguno.`}
          {!canRemove &&
            ' Cada área necesita al menos un servicio, así que el único no se puede eliminar.'}
        </p>
        <p role="status" className="sr-only">
          {announcement}
        </p>
      </section>
      {removing !== null && (
        <Dialog
          title={`¿Eliminar «${displayName(getValues(`servicios.${removing}.titulo`))}»?`}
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
                Eliminar
              </Button>
            </>
          }
        >
          <p>Se elimina de la lista. El sitio no cambia hasta que guardes.</p>
        </Dialog>
      )}
    </>
  );
}

function AreaFields() {
  const {
    register,
    control,
    formState: { errors },
  } = useFormContext<ListValues>();
  const [titulo, descripcion] = useWatch({ control, name: ['titulo', 'descripcion'] });

  return (
    <div className="flex flex-col gap-5">
      <TextField
        label="Título del área"
        {...register('titulo')}
        error={errors.titulo?.message}
        counter={counter(titulo, LIMITS.areaTitulo)}
      />
      <TextAreaField
        label="Descripción del área"
        {...register('descripcion')}
        error={errors.descripcion?.message}
        counter={counter(descripcion, LIMITS.areaDescripcion)}
      />
    </div>
  );
}

function NotaAbonoField() {
  const {
    register,
    control,
    formState: { errors },
  } = useFormContext<ListValues>();
  const notaAbono = useWatch({ control, name: 'notaAbono' });

  return (
    <TextAreaField
      label="Nota sobre el abono"
      rows={3}
      {...register('notaAbono')}
      error={errors.notaAbono?.message}
      counter={counter(notaAbono, LIMITS.notaAbono)}
    />
  );
}
