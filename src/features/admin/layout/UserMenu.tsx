import { useId, useRef, useState } from 'react';
import { ChevronIcon } from '@/components/icons';
import { ADMIN_LOGOUT_PATH } from '@/config';
import type { ResourceState } from '@/features/admin/useResource';
import { useClickOutside } from '@/hooks/useClickOutside';
import { useEscapeKey } from '@/hooks/useEscapeKey';
import type { Me } from '@/lib/admin-api';

export function UserMenu({ me }: { me: ResourceState<Me> }) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  useClickOutside(containerRef, open, () => setOpen(false));
  useEscapeKey(open, () => {
    setOpen(false);
    buttonRef.current?.focus();
  });

  if (me.status === 'loading') {
    return <span aria-hidden="true" className="skeleton h-11 w-full" />;
  }

  const name = me.status === 'ready' ? (me.data.nombre ?? me.data.email) : 'Tu cuenta';
  const email = me.status === 'ready' && me.data.nombre ? me.data.email : null;

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen(!open)}
        className="flex min-h-11 w-full cursor-pointer items-center justify-between gap-3 rounded px-3 text-left text-ui font-semibold text-night-900 transition-colors hover:bg-white/70"
      >
        <span className="min-w-0 wrap-anywhere">
          <span className="sr-only">Sesión iniciada como</span> {name}
        </span>
        <ChevronIcon />
      </button>
      <div
        id={menuId}
        hidden={!open}
        className="absolute inset-x-0 bottom-full mb-2 rounded border border-line bg-white p-2 shadow-menu"
      >
        {email && <p className="px-3 py-2 text-ui-sm wrap-anywhere text-ink-600">{email}</p>}
        <a
          href={ADMIN_LOGOUT_PATH}
          className="flex min-h-11 items-center rounded px-3 text-ui text-night-900 underline underline-offset-4 transition-colors hover:bg-mist-100"
        >
          Cerrar sesión
        </a>
      </div>
    </div>
  );
}
