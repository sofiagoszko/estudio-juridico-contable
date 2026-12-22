import type { Area } from '@shared/content/schema';
import { type DatosSecciones, seccionSchemas } from '@shared/content/sections';
import { useFormContext, useWatch } from 'react-hook-form';
import { TextAreaField } from '@/components/TextAreaField';
import { TextField } from '@/components/TextField';
import { SectionEditor } from '@/features/admin/sections/SectionEditor';
import {
  type AreaValues,
  counter,
  LIMITS,
  withMessages,
} from '@/features/admin/services/service-form';
import { ServiceList } from '@/features/admin/services/ServiceList';
import { useResource } from '@/features/admin/useResource';
import { fetchSection } from '@/lib/admin-api';

interface ServicesPageProps {
  area: Area;
  title: string;
}

export function ServicesPage({ area, title }: ServicesPageProps) {
  const profesionales = useResource((signal) =>
    fetchSection('profesionales', seccionSchemas.profesionales, signal),
  );
  const loaded = profesionales.status === 'ready' ? profesionales.data.data : null;

  const fields = (
    <>
      <AreaFields />
      {area === 'contable' && <NotaAbonoField />}
      {profesionales.status === 'error' && (
        <p className="text-ui-sm text-ink-600">
          No pudimos cargar los datos de las profesionales, así que no se puede mostrar el mensaje
          de WhatsApp por defecto ni probar los enlaces. Lo demás funciona igual.
        </p>
      )}
      <ServiceList area={area} profesionales={loaded} />
    </>
  );

  return area === 'juridica' ? (
    <SectionEditor
      seccion="servicios-juridicos"
      schema={seccionSchemas['servicios-juridicos']}
      title={title}
      prepare={withMessages}
    >
      {fields}
    </SectionEditor>
  ) : (
    <SectionEditor
      seccion="servicios-contables"
      schema={seccionSchemas['servicios-contables']}
      title={title}
      prepare={withMessages}
    >
      {fields}
    </SectionEditor>
  );
}

function AreaFields() {
  const {
    register,
    control,
    formState: { errors },
  } = useFormContext<AreaValues>();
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
  } = useFormContext<DatosSecciones['servicios-contables']>();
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
