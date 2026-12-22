import { type DatosSecciones, seccionSchemas } from '@shared/content/sections';
import type { ReactNode } from 'react';
import { useFormContext, useWatch } from 'react-hook-form';
import { TextAreaField } from '@/components/TextAreaField';
import { TextField } from '@/components/TextField';
import { PREVIEW_VIEWPORTS } from '@/config';
import { type ImageView, ImageField } from '@/features/admin/media/ImageField';
import { ViewportPreview } from '@/features/admin/media/ViewportPreview';
import { counter, maxOf } from '@/features/admin/sections/field-limits';
import { SectionEditor } from '@/features/admin/sections/SectionEditor';
import { Hero } from '@/features/home/Hero';

type PortadaValues = DatosSecciones['portada'];

export function PortadaPage({ title }: { title: string }) {
  return (
    <SectionEditor seccion="portada" schema={seccionSchemas.portada} title={title}>
      <PortadaFields />
    </SectionEditor>
  );
}

function PortadaFields() {
  const {
    control,
    register,
    setValue,
    formState: { errors },
  } = useFormContext<PortadaValues>();
  const [rotulo = '', titulo = '', subtitulo = '', imagen = '', imagenMovil = ''] = useWatch({
    control,
    name: ['rotulo', 'titulo', 'subtitulo', 'imagen', 'imagenMovil'],
  });
  const { shape } = seccionSchemas.portada;
  const hero = { rotulo, titulo, subtitulo, imagen, imagenMovil };

  const applyPhoto = ([grande, movil]: string[]) => {
    if (!grande || !movil) return;
    setValue('imagen', grande, { shouldDirty: true });
    setValue('imagenMovil', movil, { shouldDirty: true });
  };

  const heroIn = (viewport: { width: number; height: number }) => (background: ReactNode) => (
    <ViewportPreview viewport={viewport}>
      <Hero hero={hero} background={background} />
    </ViewportPreview>
  );

  const views: ImageView[] = [
    {
      label: 'En la computadora',
      className: 'min-w-0 flex-[1_1_24rem]',
      render: heroIn(PREVIEW_VIEWPORTS.computadora),
    },
    {
      label: 'En el celular',
      className: 'w-40 flex-none',
      render: heroIn(PREVIEW_VIEWPORTS.celular),
    },
  ];

  return (
    <div className="flex flex-col gap-5">
      <TextField
        label="Rótulo"
        help="Texto corto arriba del título, por ejemplo «Abogacía · Contabilidad e impuestos»."
        {...register('rotulo')}
        error={errors.rotulo?.message}
        counter={counter(rotulo, maxOf(shape.rotulo))}
      />
      <TextField
        label="Título"
        help="Es el nombre del estudio y el título principal de la página."
        {...register('titulo')}
        error={errors.titulo?.message}
        counter={counter(titulo, maxOf(shape.titulo))}
      />
      <TextAreaField
        label="Subtítulo"
        help="Una o dos oraciones que cuentan qué hace el estudio."
        {...register('subtitulo')}
        error={errors.subtitulo?.message}
        counter={counter(subtitulo, maxOf(shape.subtitulo))}
      />
      <ImageField
        label="Foto de fondo"
        help="Se ve detrás del título, con una capa oscura para que el texto se lea bien. Usá una foto horizontal en JPG o PNG."
        value={imagen}
        usos={['portada', 'portada-movil']}
        onUploaded={applyPhoto}
        error={errors.imagen?.message ?? errors.imagenMovil?.message}
        views={views}
      />
    </div>
  );
}
