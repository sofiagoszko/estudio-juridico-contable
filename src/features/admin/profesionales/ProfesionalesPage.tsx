import type { Area, Profesional } from '@shared/content/schema';
import { type DatosSecciones, seccionSchemas } from '@shared/content/sections';
import { whatsappDeProfesional } from '@shared/whatsapp';
import { useEffect, useState } from 'react';
import { useFormContext, useWatch } from 'react-hook-form';
import { TextAreaField } from '@/components/TextAreaField';
import { TextField } from '@/components/TextField';
import { LINK_STYLES } from '@/components/link-styles';
import { CONTACT_AREAS } from '@/config';
import { ImageField } from '@/features/admin/media/ImageField';
import { AreaTabs } from '@/features/admin/profesionales/AreaTabs';
import { counter, maxOf } from '@/features/admin/sections/field-limits';
import { SectionEditor } from '@/features/admin/sections/SectionEditor';
import { useSaveStatus } from '@/features/admin/sections/useSectionSave';

type ProfesionalesValues = DatosSecciones['profesionales'];

const PROFESIONAL_SHAPE = seccionSchemas.profesionales.shape.juridica.shape;
const isField = (key: string): key is keyof Profesional => key in PROFESIONAL_SHAPE;
const FIELDS = Object.keys(PROFESIONAL_SHAPE).filter(isField);

export function ProfesionalesPage({ title }: { title: string }) {
  return (
    <SectionEditor seccion="profesionales" schema={seccionSchemas.profesionales} title={title}>
      <ProfessionalTabs />
    </SectionEditor>
  );
}

function ProfessionalTabs() {
  const {
    setFocus,
    formState: { errors },
  } = useFormContext<ProfesionalesValues>();
  const status = useSaveStatus();
  const [active, setActive] = useState<Area>(CONTACT_AREAS[0].area);
  const [seenStatus, setSeenStatus] = useState(status);
  const [errorToFocus, setErrorToFocus] = useState<{ path: `${Area}.${keyof Profesional}` }>();

  // Un error al guardar puede quedar en la pestaña que no se ve: se pasa a esa pestaña.
  if (status !== seenStatus) {
    setSeenStatus(status);
    if (status.kind === 'error' && status.error.kind === 'validation') {
      const area = errors[active] ? active : CONTACT_AREAS.find((tab) => errors[tab.area])?.area;
      const field = area && FIELDS.find((name) => errors[area]?.[name]);
      if (area && field) {
        setActive(area);
        setErrorToFocus({ path: `${area}.${field}` });
      }
    }
  }

  useEffect(() => {
    if (errorToFocus) setFocus(errorToFocus.path);
  }, [errorToFocus, setFocus]);

  return (
    <AreaTabs
      label="Profesional de cada área"
      active={active}
      onSelect={setActive}
      hasErrors={(area) => Boolean(errors[area])}
      renderPanel={(area) => <ProfessionalFields area={area} />}
    />
  );
}

function ProfessionalFields({ area }: { area: Area }) {
  const {
    control,
    register,
    setValue,
    trigger,
    formState: { errors },
  } = useFormContext<ProfesionalesValues>();
  const profesional = useWatch({ control, name: area });
  const fieldErrors = errors[area];
  const { shape } = seccionSchemas.profesionales.shape[area];
  const whatsapp = shape.whatsapp.safeParse(profesional.whatsapp);

  return (
    <div className="flex flex-col gap-5">
      <ImageField
        label="Foto"
        help="Se ve en Sobre nosotras. Usá una foto vertical en JPG o PNG, en lo posible con la cara cerca del centro."
        value={profesional.foto}
        usos={['profesional']}
        onUploaded={([clave]) => {
          if (clave) setValue(`${area}.foto`, clave, { shouldDirty: true });
        }}
        error={fieldErrors?.foto?.message}
      />
      <TextField
        label="Nombre"
        help="Como querés que aparezca, por ejemplo «Dra. Laura Fernández»."
        {...register(`${area}.nombre`)}
        error={fieldErrors?.nombre?.message}
        counter={counter(profesional.nombre, maxOf(shape.nombre))}
      />
      <TextField
        label="Título"
        help="Por ejemplo, «Abogada (UBA)»."
        {...register(`${area}.titulo`)}
        error={fieldErrors?.titulo?.message}
        counter={counter(profesional.titulo, maxOf(shape.titulo))}
      />
      <TextField
        label="Matrícula o trayectoria"
        help="Aparece al lado del título, por ejemplo «Colegio de Abogados, T.º 58 F.º 214»."
        {...register(`${area}.matriculaOTrayectoria`)}
        error={fieldErrors?.matriculaOTrayectoria?.message}
        counter={counter(profesional.matriculaOTrayectoria, maxOf(shape.matriculaOTrayectoria))}
      />
      <TextAreaField
        label="Descripción"
        help="Unas líneas sobre su experiencia y cómo trabaja."
        {...register(`${area}.descripcion`)}
        error={fieldErrors?.descripcion?.message}
        counter={counter(profesional.descripcion, maxOf(shape.descripcion))}
      />
      <TextField
        label="Teléfono"
        type="tel"
        autoComplete="off"
        help="Se muestra en Contacto, en el footer y en la pantalla de consulta enviada. Por ejemplo, +54 9 221 555-0101."
        {...register(`${area}.telefono`)}
        error={fieldErrors?.telefono?.message}
      />
      <div className="flex flex-col gap-2">
        <TextField
          label="WhatsApp"
          inputMode="numeric"
          autoComplete="off"
          help="Escribí 549, la característica sin el 0 y el número sin el 15, todo junto y sin espacios. Por ejemplo, 5492215550101."
          {...register(`${area}.whatsapp`, {
            onChange: () => void trigger(`${area}.whatsapp`),
          })}
          error={fieldErrors?.whatsapp?.message}
        />
        {whatsapp.success && (
          <div className="flex flex-wrap items-center gap-x-6 text-base text-ink-600">
            <p>Así queda el enlace: wa.me/{whatsapp.data}</p>
            <a
              href={whatsappDeProfesional({ nombre: profesional.nombre, whatsapp: whatsapp.data })}
              target="_blank"
              rel="noopener noreferrer"
              className={LINK_STYLES.action}
            >
              Probar enlace <span className="sr-only">(se abre en otra pestaña)</span>
            </a>
          </div>
        )}
      </div>
      <TextField
        label="Email"
        type="email"
        autoComplete="off"
        help="Se muestra en Sobre nosotras, en Contacto y en el footer."
        {...register(`${area}.email`)}
        error={fieldErrors?.email?.message}
      />
    </div>
  );
}
