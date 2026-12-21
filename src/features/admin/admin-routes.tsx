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

export const adminRoutes: RouteObject[] = [
  {
    path: ADMIN_PATH,
    element: <AdminLayout />,
    children: [
      { index: true, element: <AdminHome /> },
      ...ADMIN_SECTIONS.map(({ seccion, label }) => ({
        path: adminSectionPath(seccion),
        element: <PendingSection key={seccion} title={label} />,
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
