import type { Area } from '@shared/content/schema';
import { seccionSchemas } from '@shared/content/sections';
import { Outlet } from 'react-router';
import { adminSectionPath } from '@/config';
import { SectionEditor } from '@/features/admin/sections/SectionEditor';
import { type ServicesContext, withMessages } from '@/features/admin/services/service-form';
import { useResource } from '@/features/admin/useResource';
import { fetchSection } from '@/lib/admin-api';

interface ServicesPageProps {
  area: Area;
  title: string;
}

export function ServicesPage({ area, title }: ServicesPageProps) {
  const profesionales = useResource((signal) =>
    fetchSection('profesionales', seccionSchemas.profesionales, signal),
  );
  const seccion = area === 'juridica' ? 'servicios-juridicos' : 'servicios-contables';
  const basePath = adminSectionPath(seccion);
  const context: ServicesContext = {
    area,
    profesionales: profesionales.status === 'ready' ? profesionales.data.data : null,
    profesionalesFailed: profesionales.status === 'error',
    basePath,
  };
  const pages = <Outlet context={context} />;

  return seccion === 'servicios-juridicos' ? (
    <SectionEditor
      seccion={seccion}
      schema={seccionSchemas[seccion]}
      title={title}
      prepare={withMessages}
      scope={basePath}
    >
      {pages}
    </SectionEditor>
  ) : (
    <SectionEditor
      seccion={seccion}
      schema={seccionSchemas[seccion]}
      title={title}
      prepare={withMessages}
      scope={basePath}
    >
      {pages}
    </SectionEditor>
  );
}
