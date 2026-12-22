import { type DatosSecciones, seccionSchemas } from '@shared/content/sections';
import { useFormContext, useWatch } from 'react-hook-form';
import { TextAreaField } from '@/components/TextAreaField';
import { TextField } from '@/components/TextField';
import { counter, maxOf } from '@/features/admin/sections/field-limits';
import { SectionEditor } from '@/features/admin/sections/SectionEditor';

type NosotrasValues = DatosSecciones['nosotras'];

export function NosotrasPage({ title }: { title: string }) {
  return (
    <SectionEditor seccion="nosotras" schema={seccionSchemas.nosotras} title={title}>
      <NosotrasFields />
    </SectionEditor>
  );
}

function NosotrasFields() {
  const {
    control,
    register,
    formState: { errors },
  } = useFormContext<NosotrasValues>();
  const [rotulo, titulo, texto] = useWatch({ control, name: ['rotulo', 'titulo', 'texto'] });
  const { shape } = seccionSchemas.nosotras;

  return (
    <div className="flex flex-col gap-5">
      <TextField
        label="Rótulo"
        help="Texto corto arriba del título, por ejemplo «Quiénes somos»."
        {...register('rotulo')}
        error={errors.rotulo?.message}
        counter={counter(rotulo, maxOf(shape.rotulo))}
      />
      <TextField
        label="Título"
        help="El título de la sección, por ejemplo «Sobre nosotras»."
        {...register('titulo')}
        error={errors.titulo?.message}
        counter={counter(titulo, maxOf(shape.titulo))}
      />
      <TextAreaField
        label="Texto"
        help="Cuenta quiénes son y cómo trabajan. Las fichas de cada profesional se editan en Profesionales."
        rows={8}
        {...register('texto')}
        error={errors.texto?.message}
        counter={counter(texto, maxOf(shape.texto))}
      />
    </div>
  );
}
