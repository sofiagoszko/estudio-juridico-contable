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
import { ServicesPage } from '@/features/admin/services/ServicesPage';

export const adminRoutes: RouteObject[] = [
  {
    path: ADMIN_PATH,
    element: <AdminLayout />,
    children: [
      { index: true, element: <AdminHome /> },
      ...ADMIN_SECTIONS.map(({ seccion, label }) => ({
        path: adminSectionPath(seccion),
        element: sectionPage(seccion, label),
      })),
      {
        path: ADMIN_VERSIONS_PATH,
        element: <PendingSection key="versiones" title={ADMIN_LABELS.versions} />,
      },
      { path: ADMIN_HELP_PATH, element: <HelpPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
];

function sectionPage(seccion: Seccion, title: string) {
  switch (seccion) {
    case 'servicios-juridicos':
      return <ServicesPage key={seccion} area="juridica" title={title} />;
    case 'servicios-contables':
      return <ServicesPage key={seccion} area="contable" title={title} />;
    default:
      return <PendingSection key={seccion} title={title} />;
  }
}
