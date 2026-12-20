import type { Profesional } from '@shared/content/schema';
import { whatsappDeProfesional } from '@shared/whatsapp';
import { ArrowIcon, WhatsappIcon } from '@/components/icons';
import { Link } from '@/components/Link';
import { mediaUrl } from '@/utils/media';

export function ProfessionalCard({ professional }: { professional: Profesional }) {
  const { nombre, titulo, matriculaOTrayectoria, descripcion, foto, email } = professional;

  return (
    <article className="flex min-w-0 flex-col gap-3.5">
      <img
        src={mediaUrl(foto)}
        alt={`Foto de ${nombre}`}
        loading="lazy"
        className="aspect-4/5 w-full rounded bg-line-soft object-cover md:max-w-90"
      />
      <h3 className="pt-2.5 font-serif text-[1.75rem] leading-tight font-bold text-night-900">
        {nombre}
      </h3>
      <p className="text-base text-ink-600">
        {titulo} · {matriculaOTrayectoria}
      </p>
      <p className="max-w-130 text-body-sm">{descripcion}</p>
      <div className="flex flex-wrap gap-x-6 gap-y-1 pt-1">
        <Link variant="action" href={`mailto:${email}`}>
          <span className="wrap-anywhere">{email}</span>
        </Link>
        <Link
          variant="action"
          href={whatsappDeProfesional(professional)}
          aria-label={`Escribir por WhatsApp a ${nombre}`}
        >
          <WhatsappIcon />
          WhatsApp
          <ArrowIcon />
        </Link>
      </div>
    </article>
  );
}
