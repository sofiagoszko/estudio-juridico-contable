import type { Seccion } from '@shared/content/sections';
import type { RouteObject } from 'react-router';
import { ADMIN_HELP_PATH, ADMIN_PATH, ADMIN_SECTIONS, adminSectionPath } from '@/config';
import { HelpPage } from '@/features/admin/help/HelpPage';
import { AdminHome } from '@/features/admin/home/AdminHome';
import { ContactoFooterPage } from '@/features/admin/contacto-footer/ContactoFooterPage';
import { AdminLayout } from '@/features/admin/layout/AdminLayout';
import { LegalTextPage } from '@/features/admin/legal/LegalTextPage';
import { NosotrasPage } from '@/features/admin/nosotras/NosotrasPage';
import { NotFoundPage } from '@/features/admin/NotFoundPage';
import { PortadaPage } from '@/features/admin/portada/PortadaPage';
import { ProfesionalesPage } from '@/features/admin/profesionales/ProfesionalesPage';
import { SeoPage } from '@/features/admin/seo/SeoPage';
import { ServiceForm } from '@/features/admin/services/ServiceForm';
import { ServiceList } from '@/features/admin/services/ServiceList';
import { ServicesPage } from '@/features/admin/services/ServicesPage';

const SERVICE_PAGES: RouteObject[] = [
  { index: true, element: <ServiceList /> },
  { path: ':servicioId', element: <ServiceForm /> },
];

export const adminRoutes: RouteObject[] = [
  {
    path: ADMIN_PATH,
    element: <AdminLayout />,
    children: [
      { index: true, element: <AdminHome /> },
      ...ADMIN_SECTIONS.map(({ seccion, label }) => sectionRoute(seccion, label)),
      { path: ADMIN_HELP_PATH, element: <HelpPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
];

function sectionRoute(seccion: Seccion, title: string): RouteObject {
  const path = adminSectionPath(seccion);

  switch (seccion) {
    case 'portada':
      return { path, element: <PortadaPage key={seccion} title={title} /> };
    case 'servicios-juridicos':
      return {
        path,
        element: <ServicesPage key={seccion} area="juridica" title={title} />,
        children: SERVICE_PAGES,
      };
    case 'servicios-contables':
      return {
        path,
        element: <ServicesPage key={seccion} area="contable" title={title} />,
        children: SERVICE_PAGES,
      };
    case 'nosotras':
      return { path, element: <NosotrasPage key={seccion} title={title} /> };
    case 'profesionales':
      return { path, element: <ProfesionalesPage key={seccion} title={title} /> };
    case 'contacto-footer':
      return { path, element: <ContactoFooterPage key={seccion} title={title} /> };
    case 'seo':
      return { path, element: <SeoPage key={seccion} title={title} /> };
    case 'privacidad':
      return {
        path,
        element: (
          <LegalTextPage
            key={seccion}
            seccion={seccion}
            title={title}
            label="Política de privacidad"
          />
        ),
      };
    case 'aviso-legal':
      return {
        path,
        element: (
          <LegalTextPage key={seccion} seccion={seccion} title={title} label="Aviso legal" />
        ),
      };
  }
}
