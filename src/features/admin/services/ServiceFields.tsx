import type { Area, Profesional } from '@shared/content/schema';
import { mensajePorDefecto, whatsappDeServicio } from '@shared/whatsapp';
import { useFormContext, useWatch } from 'react-hook-form';
import { Button } from '@/components/Button';
import { LINK_STYLES } from '@/components/link-styles';
import { TextAreaField } from '@/components/TextAreaField';
import { TextField } from '@/components/TextField';
import {
  type AreaValues,
  counter,
  LIMITS,
  professionalOf,
} from '@/features/admin/services/service-form';
import { serviceAnchor } from '@/features/layout/navigation';
import { serviceId } from '@/utils/service-id';

export type MoveDirection = 'up' | 'down';

interface ServiceFieldsProps {
  index: number;
  total: number;
  area: Area;
  profesionales: Profesional[] | null;
  canRemove: boolean;
  onMove: (index: number, direction: MoveDirection) => void;
  onRemove: (index: number) => void;
}

export function ServiceFields({
  index,
  total,
  area,
  profesionales,
  canRemove,
  onMove,
  onRemove,
}: ServiceFieldsProps) {
  const {
    register,
    setValue,
    getValues,
    control,
    formState: { errors },
  } = useFormContext<AreaValues>();
  const servicio = useWatch({ control, name: `servicios.${index}` });
  const fieldErrors = errors.servicios?.[index];
  const profesional = professionalOf(profesionales, area);
  const defaultMessage =
    profesional && mensajePorDefecto(profesional, servicio.titulo.trim() ? servicio : undefined);
  const name = displayName(servicio.titulo);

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
    <fieldset
      data-service={index}
      className="flex flex-col gap-5 rounded border border-line bg-white p-5 md:p-6"
    >
      <legend className="float-left w-full">
        <h3 className="font-serif text-h3 text-night-900">
          <span className="sr-only">
            Servicio {index + 1} de {total}:
          </span>{' '}
          {name}
        </h3>
      </legend>
      <TextField
        label="Título"
        {...register(`servicios.${index}.titulo`, { onChange: followTitle })}
        error={fieldErrors?.titulo?.message}
        counter={counter(servicio.titulo, LIMITS.titulo)}
      />
      <div className="text-ui-sm text-ink-600">
        <p>
          Enlace a este servicio: <span className="wrap-anywhere">/#{serviceAnchor(servicio)}</span>
        </p>
        <p>Se arma con el título: si lo cambiás, cambia el enlace.</p>
        {fieldErrors?.id?.message && (
          <p className="mt-1 font-semibold text-error-700">{fieldErrors.id.message}</p>
        )}
      </div>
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
              className={LINK_STYLES.action}
            >
              Probar enlace <span className="sr-only">(se abre en otra pestaña)</span>
            </a>
          )}
        </div>
      </div>
      <div className="flex flex-wrap gap-3 border-t border-line-soft pt-5">
        <Button
          variant="secondary"
          size="small"
          data-action="up"
          disabled={index === 0}
          onClick={() => onMove(index, 'up')}
        >
          Subir <span className="sr-only">{name}</span>
        </Button>
        <Button
          variant="secondary"
          size="small"
          data-action="down"
          disabled={index === total - 1}
          onClick={() => onMove(index, 'down')}
        >
          Bajar <span className="sr-only">{name}</span>
        </Button>
        <Button
          variant="secondary"
          size="small"
          data-action="remove"
          disabled={!canRemove}
          onClick={() => onRemove(index)}
        >
          Quitar <span className="sr-only">{name}</span>
        </Button>
      </div>
    </fieldset>
  );
}

export const displayName = (titulo: string) => titulo.trim() || 'Servicio sin título';
