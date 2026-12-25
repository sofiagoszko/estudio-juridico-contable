import type { Content } from '@shared/content/schema';
import { PORTADA_MOVIL_MEDIA } from '@shared/media';
import type { ReactNode } from 'react';
import { ButtonLink } from '@/components/ButtonLink';
import { Container } from '@/components/Container';
import { SectionLabel } from '@/components/SectionLabel';
import { ANCHORS } from '@/features/layout/navigation';
import { mediaUrl } from '@/utils/media';

export const HERO_FRAME =
  'on-night relative flex min-h-[min(35rem,100svh)] items-end overflow-hidden bg-night-900 pt-28 pb-14 text-white md:min-h-[min(40rem,80svh)] md:pt-32';

interface HeroProps {
  hero: Content['portada'];
  background?: ReactNode;
}

export function Hero({ hero, background }: HeroProps) {
  return (
    <section id={ANCHORS.home} className={`${HERO_FRAME} scroll-mt-header`}>
      {background ?? (
        <picture>
          <source media={PORTADA_MOVIL_MEDIA} srcSet={mediaUrl(hero.imagenMovil)} />
          <source srcSet={mediaUrl(hero.imagen)} />
          <img alt="" fetchPriority="high" className="absolute inset-0 size-full object-cover" />
        </picture>
      )}
      <div aria-hidden="true" className="absolute inset-0 bg-night-900/65" />
      <div className="relative w-full">
        <Container>
          <div className="flex flex-wrap items-end justify-between gap-x-16 gap-y-10">
            <div className="flex min-w-0 flex-[1_1_37.5rem] flex-col gap-5.5">
              <SectionLabel onNight>{hero.rotulo}</SectionLabel>
              <h1 className="max-w-190 text-display font-normal">{hero.titulo}</h1>
            </div>
            <div className="flex min-w-0 flex-[0_1_26.25rem] flex-col gap-6">
              <p className="text-lead">{hero.subtitulo}</p>
              <div className="flex flex-wrap gap-3">
                <ButtonLink variant="light" href={`#${ANCHORS.contact}`}>
                  Consultanos
                </ButtonLink>
                <ButtonLink variant="ghost" href={`#${ANCHORS.juridica}`}>
                  Ver servicios
                </ButtonLink>
              </div>
            </div>
          </div>
        </Container>
      </div>
    </section>
  );
}
