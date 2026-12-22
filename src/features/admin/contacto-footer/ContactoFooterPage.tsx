import { type DatosSecciones, seccionSchemas } from '@shared/content/sections';
import { type ReactNode, useId } from 'react';
import { useFormContext, useWatch } from 'react-hook-form';
import { TextAreaField } from '@/components/TextAreaField';
import { TextField } from '@/components/TextField';
import { counter, maxOf } from '@/features/admin/sections/field-limits';
import { SectionEditor } from '@/features/admin/sections/SectionEditor';

type ContactoFooterValues = DatosSecciones['contacto-footer'];

export function ContactoFooterPage({ title }: { title: string }) {
  return (
    <SectionEditor
      seccion="contacto-footer"
      schema={seccionSchemas['contacto-footer']}
      title={title}
    >
      <ContactoFooterFields />
    </SectionEditor>
  );
}

function ContactoFooterFields() {
  const {
    control,
    register,
    formState: { errors },
  } = useFormContext<ContactoFooterValues>();
  const [texto, horario, descripcion] = useWatch({
    control,
    name: ['contacto.texto', 'contacto.horario', 'footer.descripcion'],
  });
  const { contacto, footer } = seccionSchemas['contacto-footer'].shape;

  return (
    <div className="flex flex-col gap-10">
      <Group title="Contacto">
        <TextAreaField
          label="Texto de introducción"
          help="Aparece arriba del formulario. Contá en cuánto tiempo responden."
          {...register('contacto.texto')}
          error={errors.contacto?.texto?.message}
          counter={counter(texto, maxOf(contacto.shape.texto))}
        />
        <TextField
          label="Horario de atención"
          help="Por ejemplo, «Lunes a viernes de 9 a 18 hs»."
          {...register('contacto.horario')}
          error={errors.contacto?.horario?.message}
          counter={counter(horario, maxOf(contacto.shape.horario))}
        />
      </Group>
      <Group title="Footer">
        <TextAreaField
          label="Descripción"
          help="Una frase corta que se ve debajo del logo, al final de cada página. Los teléfonos y mails salen de Profesionales."
          {...register('footer.descripcion')}
          error={errors.footer?.descripcion?.message}
          counter={counter(descripcion, maxOf(footer.shape.descripcion))}
        />
      </Group>
    </div>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  const headingId = useId();

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-5">
      <h2 id={headingId} className="font-serif text-h3 text-night-900">
        {title}
      </h2>
      {children}
    </section>
  );
}
