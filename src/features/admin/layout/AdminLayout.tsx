import type { Seccion } from '@shared/content/sections';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Outlet, useLocation } from 'react-router';
import { ADMIN_SIDEBAR_STORAGE_KEY } from '@/config';
import type { AdminContext } from '@/features/admin/admin-context';
import { AdminHeader, SIDEBAR_ID } from '@/features/admin/layout/AdminHeader';
import { SidebarNav } from '@/features/admin/layout/SidebarNav';
import { UserMenu } from '@/features/admin/layout/UserMenu';
import { adminPageTitle, keepsFocus, PAGE_FOCUS_SELECTOR } from '@/features/admin/navigation';
import { useResource } from '@/features/admin/useResource';
import { useStoredFlag } from '@/hooks/useStoredFlag';
import { useWarnBeforeUnload } from '@/hooks/useWarnBeforeUnload';
import { fetchMe, fetchSummary } from '@/lib/admin-api';

const MAIN_ID = 'contenido-panel';

export function AdminLayout() {
  const me = useResource(fetchMe);
  const summary = useResource(fetchSummary);
  const [dirty, setDirty] = useState<ReadonlySet<Seccion>>(new Set());
  const [collapsed, setCollapsed] = useStoredFlag(ADMIN_SIDEBAR_STORAGE_KEY);
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const { pathname } = location;
  const title = adminPageTitle(pathname);

  useWarnBeforeUnload(dirty.size > 0);
  usePageChange(pathname, title, !keepsFocus(location.state));

  const markDirty = useCallback((seccion: Seccion, isDirty: boolean) => {
    setDirty((current) => {
      if (current.has(seccion) === isDirty) return current;
      const next = new Set(current);
      if (isDirty) next.add(seccion);
      else next.delete(seccion);
      return next;
    });
  }, []);

  const context: AdminContext = { me, summary, markDirty };

  return (
    <div className="flex min-h-dvh bg-cream-50">
      <a
        href={`#${MAIN_ID}`}
        inert={menuOpen}
        className="fixed -top-25 left-4 z-30 inline-flex min-h-11 items-center rounded border-2 border-night-900 bg-white px-5 text-base font-semibold text-night-900 no-underline focus:top-3"
      >
        Saltar al contenido
      </a>
      <aside
        id={SIDEBAR_ID}
        hidden={collapsed}
        aria-label="Menú del panel"
        className="sticky top-0 hidden h-dvh w-68 flex-none flex-col gap-6 overflow-auto border-r border-line bg-mist-100 p-4 lg:flex"
      >
        <div className="flex flex-col gap-1 px-3 pt-2">
          <p className="text-ui font-semibold text-night-900">Panel de administración</p>
          <a
            href="/"
            target="_blank"
            className="inline-flex min-h-11 items-center text-ui-sm text-night-900 underline underline-offset-3 hover:text-accent-600"
          >
            Ver el sitio <span className="sr-only">(se abre en otra pestaña)</span>
          </a>
        </div>
        <SidebarNav dirty={dirty} />
        <div className="mt-auto border-t border-line pt-4">
          <UserMenu me={me} />
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <AdminHeader
          title={title}
          sidebarCollapsed={collapsed}
          onSidebarCollapsedChange={setCollapsed}
          menuOpen={menuOpen}
          onMenuOpenChange={setMenuOpen}
          me={me}
          dirty={dirty}
        />
        <main id={MAIN_ID} tabIndex={-1} inert={menuOpen} className="flex-1 outline-none">
          <div className="mx-auto flex max-w-200 flex-col gap-8 px-gutter py-10 md:py-14">
            <Outlet context={context} />
          </div>
        </main>
      </div>
    </div>
  );
}

function usePageChange(pathname: string, title: string, moveFocus: boolean) {
  const previous = useRef(pathname);

  useEffect(() => {
    document.title = `${title} · Panel de administración`;
    if (previous.current === pathname) return;
    previous.current = pathname;
    if (!moveFocus) return;
    const main = document.getElementById(MAIN_ID);
    (
      main?.querySelector<HTMLElement>(PAGE_FOCUS_SELECTOR) ??
      main?.querySelector<HTMLElement>('h1')
    )?.focus();
  }, [pathname, title, moveFocus]);
}
