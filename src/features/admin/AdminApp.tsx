import { useState } from 'react';
import { createBrowserRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { adminRoutes } from '@/features/admin/admin-routes';

export default function AdminApp() {
  const [router] = useState(() => createBrowserRouter(adminRoutes));

  return <RouterProvider router={router} />;
}
