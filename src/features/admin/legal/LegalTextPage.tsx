import { MAX_TEXTO_LEGAL } from '@shared/content/schema';
import { type DatosSecciones, seccionSchemas } from '@shared/content/sections';
import { useFormContext } from 'react-hook-form';
import { RichTextEditor } from '@/features/admin/legal/RichTextEditor';
import { SectionEditor } from '@/features/admin/sections/SectionEditor';

type SeccionLegal = 'privacidad' | 'aviso-legal';

interface LegalTextPageProps {
  seccion: SeccionLegal;
  title: string;
  label: string;
}

export function LegalTextPage({ seccion, title, label }: LegalTextPageProps) {
  return (
    <SectionEditor seccion={seccion} schema={seccionSchemas[seccion]} title={title}>
      <LegalTextField label={label} />
    </SectionEditor>
  );
}

function LegalTextField({ label }: { label: string }) {
  const { control } = useFormContext<DatosSecciones[SeccionLegal]>();

  return (
    <RichTextEditor
      control={control}
      label={label}
      help="Podés usar títulos, subtítulos, listas, negrita, cursiva y enlaces. Si pegás un texto de otro lado, se quita el formato que el sitio no admite."
      max={MAX_TEXTO_LEGAL}
    />
  );
}
