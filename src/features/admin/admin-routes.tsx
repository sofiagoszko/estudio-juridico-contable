import type { Seccion } from '@shared/content/sections';
import type { RouteObject } from 'react-router';
import {
  ADMIN_HELP_PATH,
  ADMIN_PATH,
  ADMIN_SECTIONS,
  ADMIN_VERSIONS_PATH,
  adminSectionPath,
} from '@/config';
import { HelpPage } from '@/features/admin/help/HelpPage';
import { AdminHome } from '@/features/admin/home/AdminHome';
import { AdminLayout } from '@/features/admin/layout/AdminLayout';
import { ADMIN_LABELS } from '@/features/admin/navigation';
import { NotFoundPage } from '@/features/admin/NotFoundPage';
import { PendingSection } from '@/features/admin/PendingSection';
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
      {
        path: ADMIN_VERSIONS_PATH,
        element: <PendingSection key="versiones" title={ADMIN_LABELS.versions} />,
      },
      { path: ADMIN_HELP_PATH, element: <HelpPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
];

function sectionRoute(seccion: Seccion, title: string): RouteObject {
  const path = adminSectionPath(seccion);

  switch (seccion) {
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
    default:
      return { path, element: <PendingSection key={seccion} title={title} /> };
  }
}
