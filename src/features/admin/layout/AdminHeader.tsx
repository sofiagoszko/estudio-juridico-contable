import type { Seccion } from '@shared/content/sections';
import { useEffect, useRef } from 'react';
import { NavLink } from 'react-router';
import { CloseIcon, MenuIcon, SidebarIcon } from '@/components/icons';
import { ADMIN_HELP_PATH, DESKTOP_MEDIA_QUERY } from '@/config';
import { ADMIN_LABELS } from '@/features/admin/navigation';
import { SidebarNav } from '@/features/admin/layout/SidebarNav';
import { UserMenu } from '@/features/admin/layout/UserMenu';
import type { ResourceState } from '@/features/admin/useResource';
import { useEscapeKey } from '@/hooks/useEscapeKey';
import { useFocusTrap } from '@/hooks/useFocusTrap';
import { useScrollLock } from '@/hooks/useScrollLock';
import type { Me } from '@/lib/admin-api';

export const SIDEBAR_ID = 'barra-lateral';
const MOBILE_MENU_ID = 'menu-panel';

const ICON_BUTTON =
  'min-h-11 min-w-11 cursor-pointer items-center justify-center gap-2 rounded px-2 text-ui font-medium text-night-900 transition-colors hover:bg-mist-100';

interface AdminHeaderProps {
  title: string;
  sidebarCollapsed: boolean;
  onSidebarCollapsedChange: (collapsed: boolean) => void;
  menuOpen: boolean;
  onMenuOpenChange: (open: boolean) => void;
  me: ResourceState<Me>;
  dirty: ReadonlySet<Seccion>;
}

export function AdminHeader({
  title,
  sidebarCollapsed,
  onSidebarCollapsedChange,
  menuOpen,
  onMenuOpenChange,
  me,
  dirty,
}: AdminHeaderProps) {
  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-2 border-b border-line bg-white px-3 md:px-6">
      <button
        type="button"
        aria-expanded={!sidebarCollapsed}
        aria-controls={SIDEBAR_ID}
        onClick={() => onSidebarCollapsedChange(!sidebarCollapsed)}
        className={`${ICON_BUTTON} hidden lg:inline-flex`}
      >
        <SidebarIcon />
        <span className="sr-only">{sidebarCollapsed ? 'Mostrar el menú' : 'Ocultar el menú'}</span>
      </button>
      <MobileMenu open={menuOpen} onOpenChange={onMenuOpenChange} me={me} dirty={dirty} />
      <p className="min-w-0 truncate text-ui font-semibold text-night-900">{title}</p>
      <NavLink
        to={ADMIN_HELP_PATH}
        className="ml-auto inline-flex min-h-11 items-center rounded px-3 text-ui font-medium text-night-900 underline-offset-4 hover:underline aria-[current=page]:underline"
      >
        {ADMIN_LABELS.help}
      </NavLink>
    </header>
  );
}

interface MobileMenuProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  me: ResourceState<Me>;
  dirty: ReadonlySet<Seccion>;
}

function MobileMenu({ open, onOpenChange, me, dirty }: MobileMenuProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const close = () => onOpenChange(false);

  useScrollLock(open);
  useFocusTrap(containerRef, open);
  useEscapeKey(open, () => {
    close();
    buttonRef.current?.focus();
  });
  useCloseOnDesktop(open, onOpenChange);

  return (
    <div ref={containerRef} className="lg:hidden">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={MOBILE_MENU_ID}
        onClick={() => onOpenChange(!open)}
        className={`${ICON_BUTTON} inline-flex`}
      >
        {open ? <CloseIcon /> : <MenuIcon />}
        {open ? 'Cerrar' : 'Menú'}
      </button>
      <div
        id={MOBILE_MENU_ID}
        hidden={!open}
        className="fixed inset-x-0 top-16 bottom-0 flex flex-col gap-6 overflow-auto overscroll-contain bg-mist-100 p-4"
      >
        <SidebarNav dirty={dirty} onNavigate={close} />
        <div className="mt-auto border-t border-line pt-4">
          <UserMenu me={me} />
        </div>
      </div>
    </div>
  );
}

function useCloseOnDesktop(open: boolean, onOpenChange: (open: boolean) => void) {
  useEffect(() => {
    if (!open) return;
    const query = window.matchMedia(DESKTOP_MEDIA_QUERY);
    const closeIfDesktop = () => {
      if (query.matches) onOpenChange(false);
    };

    query.addEventListener('change', closeIfDesktop);
    return () => query.removeEventListener('change', closeIfDesktop);
  }, [open, onOpenChange]);
}
