import type { Servicio } from '@shared/content/schema';
import { mensajePorDefecto, whatsappDeServicio } from '@shared/whatsapp';
import { useEffect, useRef, useState } from 'react';
import { useFormContext, useWatch } from 'react-hook-form';
import { Link, useNavigate, useParams } from 'react-router';
import { Button } from '@/components/Button';
import { ArrowIcon, ArrowLeftIcon, ErrorIcon } from '@/components/icons';
import { LINK_STYLES } from '@/components/link-styles';
import { TextAreaField } from '@/components/TextAreaField';
import { TextField } from '@/components/TextField';
import { KEEP_FOCUS } from '@/features/admin/navigation';
import { counter } from '@/features/admin/sections/field-limits';
import { useSaveStatus } from '@/features/admin/sections/useSectionSave';
import {
  type AreaValues,
  displayName,
  LIMITS,
  professionalOf,
  returnState,
  servicePath,
  useServicesContext,
} from '@/features/admin/services/service-form';
import { serviceAnchor } from '@/features/layout/navigation';
import { serviceId } from '@/utils/service-id';

const SERVICE_FIELDS = ['titulo', 'id', 'resumenMenu', 'descripcion', 'mensajeWhatsapp'] as const;

const HEADING = 'font-serif text-h3 text-night-900 outline-none';

export function ServiceForm() {
  const { servicioId = '' } = useParams<'servicioId'>();
  return <ServicePage key={servicioId} id={servicioId} />;
}

function ServicePage({ id }: { id: string }) {
  const { getValues } = useFormContext<AreaValues>();
  const [index] = useState(() =>
    getValues('servicios').findIndex((servicio) => servicio.id === id),
  );

  return index === -1 ? <ServiceNotFound /> : <ServiceEditor index={index} id={id} />;
}

function ServiceNotFound() {
  const { basePath } = useServicesContext();

  return (
    <div className="flex flex-col items-start gap-3">
      <h2 data-page-focus tabIndex={-1} className={HEADING}>
        No encontramos ese servicio
      </h2>
      <p>
        Puede que le hayan cambiado el título, que lo hayan eliminado o que todavía no esté
        guardado.
      </p>
      <Link to={basePath} className={LINK_STYLES.plain}>
        <ArrowLeftIcon />
        Volver a la lista de servicios
      </Link>
    </div>
  );
}

function ServiceEditor({ index, id }: { index: number; id: string }) {
  const { basePath } = useServicesContext();
  const {
    control,
    getValues,
    getFieldState,
    setFocus,
    formState: { errors },
  } = useFormContext<AreaValues>();
  const servicios = useWatch({ control, name: 'servicios' });
  const servicio = servicios.at(index);
  const status = useSaveStatus();
  const lastStatus = useRef(status);
  const noticeRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (status === lastStatus.current) return;
    lastStatus.current = status;
    if (status.kind === 'saved') {
      const savedId = getValues(`servicios.${index}.id`);
      if (savedId !== id) {
        void navigate(servicePath(basePath, savedId), { replace: true, state: KEEP_FOCUS });
      }
    } else if (status.kind === 'error' && status.error.kind === 'validation') {
      const field = SERVICE_FIELDS.find(
        (name) => getFieldState(`servicios.${index}.${name}`).invalid,
      );
      if (field) setFocus(`servicios.${index}.${field === 'id' ? 'titulo' : field}`);
      else noticeRef.current?.focus();
    }
  }, [status, index, id, basePath, getValues, getFieldState, setFocus, navigate]);

  if (!servicio) return <ServiceNotFound />;

  const others = servicios.flatMap((other, position) =>
    position !== index && errors.servicios?.[position] ? [{ position, titulo: other.titulo }] : [],
  );
  const areaHasErrors = Object.keys(errors).some((key) => key !== 'servicios');

  return (
    <>
      <div className="flex flex-col items-start gap-2">
        <Link to={basePath} state={returnState(index)} className={LINK_STYLES.plain}>
          <ArrowLeftIcon />
          Volver a la lista de servicios
        </Link>
        <h2 data-page-focus tabIndex={-1} className={HEADING}>
          Editar «{displayName(servicio.titulo)}»
        </h2>
      </div>
      <ServiceFields index={index} servicio={servicio} />
      {(others.length > 0 || areaHasErrors) && (
        <div ref={noticeRef} tabIndex={-1} role="alert" className="outline-none">
          <ul className="flex flex-col gap-2 text-ui-sm text-error-700">
            {others.map(({ position, titulo }) => (
              <li key={position} className="flex flex-wrap items-center gap-x-3">
                <span className="flex items-start gap-2 font-semibold">
                  <ErrorIcon />«{displayName(titulo)}» tiene datos que corregir.
                </span>
                <Link
                  to={servicePath(basePath, getValues(`servicios.${position}.id`))}
                  className={LINK_STYLES.plain}
                >
                  Corregir «{displayName(titulo)}»
                  <ArrowIcon />
                </Link>
              </li>
            ))}
            {areaHasErrors && (
              <li className="flex flex-wrap items-center gap-x-3">
                <span className="flex items-start gap-2 font-semibold">
                  <ErrorIcon />
                  Los campos del área tienen datos que corregir.
                </span>
                <Link to={basePath} className={LINK_STYLES.plain}>
                  Corregir en la lista
                  <ArrowIcon />
                </Link>
              </li>
            )}
          </ul>
        </div>
      )}
    </>
  );
}

function ServiceFields({ index, servicio }: { index: number; servicio: Servicio }) {
  const { area, profesionales, profesionalesFailed } = useServicesContext();
  const {
    register,
    setValue,
    getValues,
    formState: { errors },
  } = useFormContext<AreaValues>();
  const fieldErrors = errors.servicios?.[index];
  const profesional = professionalOf(profesionales, area);
  const defaultMessage =
    profesional && mensajePorDefecto(profesional, servicio.titulo.trim() ? servicio : undefined);

  const followTitle = () => {
    const otherIds = getValues('servicios')
      .filter((_, other) => other !== index)
      .map(({ id }) => id);
    setValue(
      `servicios.${index}.id`,
      serviceId(area, getValues(`servicios.${index}.titulo`), otherIds),
      { shouldDirty: true },
    );
  };

  return (
    <div className="flex flex-col gap-5">
      <TextField
        label="Título"
        help={`Enlace a este servicio: /#${serviceAnchor(servicio)}. Se arma con el título: si lo cambiás, cambia el enlace.`}
        {...register(`servicios.${index}.titulo`, { onChange: followTitle })}
        error={fieldErrors?.titulo?.message ?? fieldErrors?.id?.message}
        counter={counter(servicio.titulo, LIMITS.titulo)}
      />
      <TextField
        label="Resumen para el menú"
        help="Es el texto corto que aparece debajo del título en el menú del sitio."
        {...register(`servicios.${index}.resumenMenu`)}
        error={fieldErrors?.resumenMenu?.message}
        counter={counter(servicio.resumenMenu, LIMITS.resumenMenu)}
      />
      <TextAreaField
        label="Descripción"
        {...register(`servicios.${index}.descripcion`)}
        error={fieldErrors?.descripcion?.message}
        counter={counter(servicio.descripcion, LIMITS.descripcion)}
      />
      <div className="flex flex-col gap-3">
        <TextAreaField
          label="Mensaje de WhatsApp"
          rows={3}
          placeholder={defaultMessage ?? undefined}
          help={
            defaultMessage
              ? `Si lo dejás vacío, se usa este mensaje: «${defaultMessage}»`
              : 'Si lo dejás vacío, se usa el mensaje por defecto.'
          }
          {...register(`servicios.${index}.mensajeWhatsapp`)}
          error={fieldErrors?.mensajeWhatsapp?.message}
          counter={counter(servicio.mensajeWhatsapp, LIMITS.mensajeWhatsapp)}
        />
        {profesionalesFailed && (
          <p className="text-ui-sm text-ink-600">
            No pudimos cargar los datos de las profesionales, así que no se puede mostrar el mensaje
            de WhatsApp por defecto ni probar el enlace. Lo demás funciona igual.
          </p>
        )}
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          {servicio.mensajeWhatsapp?.trim() && (
            <Button
              variant="secondary"
              size="small"
              onClick={() =>
                setValue(`servicios.${index}.mensajeWhatsapp`, '', { shouldDirty: true })
              }
            >
              Usar el mensaje por defecto
            </Button>
          )}
          {profesionales && profesional && (
            <a
              href={whatsappDeServicio(profesionales, area, servicio)}
              target="_blank"
              rel="noopener noreferrer"
              className={LINK_STYLES.plain}
            >
              Probar enlace <span className="sr-only">(se abre en otra pestaña)</span>
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
