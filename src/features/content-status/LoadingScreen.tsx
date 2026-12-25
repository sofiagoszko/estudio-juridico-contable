import { Container } from '@/components/Container';
import { StatusHeader } from '@/features/content-status/StatusHeader';
import { HERO_FRAME } from '@/features/home/Hero';

const Bar = ({ size, onNight = false }: { size: string; onNight?: boolean }) => (
  <span className={`skeleton ${onNight ? 'skeleton-on-night' : ''} ${size}`} />
);

function HomeSkeleton() {
  return (
    <section className={HERO_FRAME}>
      <div className="relative w-full">
        <Container>
          <div className="flex flex-wrap items-end justify-between gap-x-16 gap-y-10">
            <div className="flex min-w-0 flex-[1_1_37.5rem] flex-col gap-5.5">
              <Bar onNight size="h-4 w-60 max-w-full" />
              <Bar onNight size="h-10 w-full max-w-170 md:h-16" />
              <Bar onNight size="h-10 w-4/5 max-w-130 md:h-16" />
            </div>
            <div className="flex min-w-0 flex-[0_1_26.25rem] flex-col gap-6">
              <div className="flex flex-col gap-2.5">
                <Bar onNight size="h-5 w-full" />
                <Bar onNight size="h-5 w-full" />
                <Bar onNight size="h-5 w-2/3" />
              </div>
              <div className="flex flex-wrap gap-3">
                <Bar onNight size="h-13 w-38 md:h-12" />
                <Bar onNight size="h-13 w-38 md:h-12" />
              </div>
            </div>
          </div>
        </Container>
      </div>
    </section>
  );
}

function TextPageSkeleton() {
  return (
    <div className="pt-header">
      <Container>
        <div className="flex max-w-180 flex-col gap-8 py-section">
          <Bar size="h-9 w-80 max-w-full md:h-12" />
          <div className="flex flex-col gap-3">
            <Bar size="h-5 w-full" />
            <Bar size="h-5 w-full" />
            <Bar size="h-5 w-3/4" />
          </div>
          <div className="flex flex-col gap-3">
            <Bar size="h-5 w-full" />
            <Bar size="h-5 w-5/6" />
          </div>
        </div>
      </Container>
    </div>
  );
}

export function LoadingScreen({ textPage }: { textPage: boolean }) {
  return (
    <>
      <StatusHeader solid={textPage} />
      <main aria-busy="true">
        <p role="status" className="sr-only">
          Cargando…
        </p>
        <div aria-hidden="true">{textPage ? <TextPageSkeleton /> : <HomeSkeleton />}</div>
      </main>
    </>
  );
}
