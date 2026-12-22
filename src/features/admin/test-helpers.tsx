import { render } from '@testing-library/react';
import { createMemoryRouter, type RouteObject } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { vi } from 'vitest';
import { adminRoutes } from '@/features/admin/admin-routes';

export type ApiHandlers = Record<string, (init?: RequestInit) => Response | Promise<Response>>;

export const SUPPORT = { whatsapp: '5492215550000', email: 'soporte@example.com' };

export const defaultHandlers = (): ApiHandlers => ({
  '/api/admin/me': () => Response.json({ email: 'laura@example.com', nombre: 'Laura' }),
  '/api/admin/resumen': () => Response.json({ secciones: [] }),
  '/api/admin/soporte': () => Response.json({ soporte: SUPPORT }),
});

export function mockApi(handlers: ApiHandlers) {
  return vi.spyOn(globalThis, 'fetch').mockImplementation((input, init) => {
    const path =
      typeof input === 'string' ? input : input instanceof URL ? input.pathname : input.url;
    const handler = handlers[path];

    return Promise.resolve(
      handler
        ? handler(init)
        : Response.json({ error: { code: 'not_found', message: 'No existe.' } }, { status: 404 }),
    );
  });
}

export function renderPanel(path = '/admin', routes: RouteObject[] = adminRoutes) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  const view = render(<RouterProvider router={router} />);
  return { router, ...view };
}
