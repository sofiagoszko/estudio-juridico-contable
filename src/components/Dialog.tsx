import { type ReactNode, useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useEscapeKey } from '@/hooks/useEscapeKey';
import { useFocusTrap } from '@/hooks/useFocusTrap';
import { useInertOutside } from '@/hooks/useInertOutside';
import { useScrollLock } from '@/hooks/useScrollLock';

interface DialogProps {
  title: string;
  children: ReactNode;
  actions: ReactNode;
  onClose: () => void;
}

export function Dialog({ title, children, actions, onClose }: DialogProps) {
  const ref = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const bodyId = useId();

  useScrollLock(true);
  useFocusTrap(ref, true);
  useInertOutside(ref, true);
  useEscapeKey(true, onClose);

  useEffect(() => {
    const previous = document.activeElement;
    const initial =
      ref.current?.querySelector<HTMLElement>('[data-autofocus]') ??
      ref.current?.querySelector<HTMLElement>('button');
    initial?.focus();

    return () => {
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus();
    };
  }, []);

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-night-900/60 p-gutter">
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={bodyId}
        className="on-light w-full max-w-lg rounded bg-white p-6 shadow-menu md:p-8"
      >
        <h2 id={titleId} className="font-serif text-h3 text-night-900">
          {title}
        </h2>
        <div id={bodyId} className="mt-3 text-body text-ink-600">
          {children}
        </div>
        <div className="mt-6 flex flex-wrap justify-end gap-3">{actions}</div>
      </div>
    </div>,
    document.body,
  );
}
