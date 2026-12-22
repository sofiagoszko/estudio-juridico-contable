import { type DatosSecciones, seccionSchemas } from '@shared/content/sections';
import type { ReactNode } from 'react';
import { useFormContext, useWatch } from 'react-hook-form';
import { TextAreaField } from '@/components/TextAreaField';
import { TextField } from '@/components/TextField';
import { type ImageView, ImageField } from '@/features/admin/media/ImageField';
import { counter, maxOf } from '@/features/admin/sections/field-limits';
import { SectionEditor } from '@/features/admin/sections/SectionEditor';
import { mediaUrl } from '@/utils/media';

type SeoValues = DatosSecciones['seo'];

export function SeoPage({ title }: { title: string }) {
  return (
    <SectionEditor seccion="seo" schema={seccionSchemas.seo} title={title}>
      <SeoFields />
    </SectionEditor>
  );
}

function SeoFields() {
  const {
    control,
    register,
    setValue,
    formState: { errors },
  } = useFormContext<SeoValues>();
  const [titulo = '', descripcion = '', imagen = ''] = useWatch({
    control,
    name: ['titulo', 'descripcion', 'imagen'],
  });
  const { shape } = seccionSchemas.seo;

  const sharePreview: ImageView = {
    label: 'Así se ve al compartir el enlace',
    className: 'w-full max-w-md',
    render: (background) => (
      <SharePreview titulo={titulo} descripcion={descripcion}>
        {background ?? (
          <img src={mediaUrl(imagen)} alt="" className="absolute inset-0 size-full object-cover" />
        )}
      </SharePreview>
    ),
  };

  return (
    <div className="flex flex-col gap-5">
      <TextField
        label="Título"
        help="Es el título que muestran Google y WhatsApp, y el nombre de la pestaña del navegador."
        {...register('titulo')}
        error={errors.titulo?.message}
        counter={counter(titulo, maxOf(shape.titulo))}
      />
      <TextAreaField
        label="Descripción"
        help="Una o dos oraciones que aparecen debajo del título en Google y al compartir el enlace."
        rows={3}
        {...register('descripcion')}
        error={errors.descripcion?.message}
        counter={counter(descripcion, maxOf(shape.descripcion))}
      />
      <ImageField
        label="Imagen de vista previa"
        help="Es la foto que aparece al compartir el enlace del sitio por WhatsApp o en redes. Usá una foto horizontal en JPG o PNG."
        value={imagen}
        usos={['seo']}
        onUploaded={([clave]) => {
          if (clave) setValue('imagen', clave, { shouldDirty: true });
        }}
        error={errors.imagen?.message}
        views={[sharePreview]}
      />
    </div>
  );
}

interface SharePreviewProps {
  titulo: string;
  descripcion: string;
  children: ReactNode;
}

function SharePreview({ titulo, descripcion, children }: SharePreviewProps) {
  return (
    <div className="bg-mist-100">
      <div className="relative aspect-[1200/630] w-full bg-line-soft">{children}</div>
      <div className="flex flex-col gap-1 px-4 py-3">
        <p className="text-ui-sm text-ink-600">{window.location.host}</p>
        <p className="line-clamp-2 font-semibold text-ink-900">{titulo}</p>
        <p className="line-clamp-2 text-ui-sm text-ink-600">{descripcion}</p>
      </div>
    </div>
  );
}
