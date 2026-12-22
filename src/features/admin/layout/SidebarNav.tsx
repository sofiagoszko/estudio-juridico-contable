import type { Seccion } from '@shared/content/sections';
import { NavLink } from 'react-router';
import { ADMIN_PATH, ADMIN_SECTIONS, ADMIN_VERSIONS_PATH, adminSectionPath } from '@/config';
import { ADMIN_LABELS } from '@/features/admin/navigation';

const LINK =
  'flex min-h-11 items-center justify-between gap-3 rounded px-3 text-ui text-ink-900 no-underline transition-colors hover:bg-white/70 aria-[current=page]:bg-white aria-[current=page]:font-semibold aria-[current=page]:text-night-900';

interface SidebarNavProps {
  dirty: ReadonlySet<Seccion>;
  onNavigate?: () => void;
}

export function SidebarNav({ dirty, onNavigate }: SidebarNavProps) {
  const items = [
    { to: ADMIN_PATH, label: ADMIN_LABELS.home, seccion: null },
    ...ADMIN_SECTIONS.map(({ seccion, label }) => ({
      to: adminSectionPath(seccion),
      label,
      seccion,
    })),
    { to: ADMIN_VERSIONS_PATH, label: ADMIN_LABELS.versions, seccion: null },
  ];

  return (
    <nav aria-label="Secciones del panel">
      <ul className="flex flex-col gap-1">
        {items.map(({ to, label, seccion }) => (
          <li key={to}>
            <NavLink to={to} end={to === ADMIN_PATH} onClick={onNavigate} className={LINK}>
              {label}
              {seccion && dirty.has(seccion) && (
                <>
                  {' '}
                  <span
                    aria-hidden="true"
                    className="size-2.5 flex-none rounded-full bg-accent-600"
                  />
                  <span className="sr-only">(con cambios sin guardar)</span>
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
