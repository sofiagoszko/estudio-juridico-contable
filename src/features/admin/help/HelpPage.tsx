import guide from '../../../../docs/producto.md?raw';
import { Markdown } from '@/components/Markdown';
import { PageTitle } from '@/features/admin/layout/PageTitle';
import { ADMIN_LABELS } from '@/features/admin/navigation';
import { SupportLinks } from '@/features/admin/support/SupportLinks';

export function HelpPage() {
  return (
    <>
      <PageTitle>{ADMIN_LABELS.help}</PageTitle>
      <Markdown source={guide} />
      <section
        aria-labelledby="ayuda-contacto"
        className="flex flex-col items-start gap-4 rounded border border-line bg-white p-6"
      >
        <h2 id="ayuda-contacto" className="font-serif text-h3 text-night-900">
          ¿Algo no funciona o tenés una duda?
        </h2>
        <SupportLinks
          intro="Escribile a la desarrolladora del sitio:"
          message="Hola, necesito ayuda con el panel del sitio."
        />
      </section>
    </>
  );
}
