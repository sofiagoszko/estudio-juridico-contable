import { MAX_PRIVACIDAD } from '@shared/content/schema';
import { type DatosSecciones, seccionSchemas } from '@shared/content/sections';
import { useFormContext } from 'react-hook-form';
import { RichTextEditor } from '@/features/admin/privacidad/RichTextEditor';
import { SectionEditor } from '@/features/admin/sections/SectionEditor';

export function PrivacidadPage({ title }: { title: string }) {
  return (
    <SectionEditor seccion="privacidad" schema={seccionSchemas.privacidad} title={title}>
      <PrivacidadFields />
    </SectionEditor>
  );
}

function PrivacidadFields() {
  const { control } = useFormContext<DatosSecciones['privacidad']>();

  return (
    <RichTextEditor
      control={control}
      label="Política de privacidad"
      help="Podés usar títulos, subtítulos, listas, negrita, cursiva y enlaces. Si pegás un texto de otro lado, se quita el formato que el sitio no admite."
      max={MAX_PRIVACIDAD}
    />
  );
}
