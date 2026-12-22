import type { Editor } from '@tiptap/react';
import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { ArrowIcon } from '@/components/icons';
import { LINK_PREVIEW_CLOSE_DELAY_MS, LINK_PREVIEW_MIN_WIDTH_PX } from '@/config';
import { linkAtCursor } from '@/features/admin/privacidad/link-at-cursor';

interface Shown {
  href: string;
  top: number;
  left: number;
}

interface Box {
  bottom: number;
  left: number;
}

function place(container: HTMLElement | null, href: string, box: Box): Shown | null {
  const bounds = container?.getBoundingClientRect();
  if (!bounds) return null;
  const left = Math.min(box.left - bounds.left, bounds.width - LINK_PREVIEW_MIN_WIDTH_PX);
  return { href, top: box.bottom - bounds.top, left: Math.max(0, left) };
}

interface LinkPreviewProps {
  editor: Editor;
  className: string;
  children: ReactNode;
}

// Muestra la dirección del enlace que está bajo el mouse o bajo el cursor, con un enlace para
// abrirla: dentro del editor los enlaces no se pueden seguir, porque un clic ubica el cursor.
export function LinkPreview({ editor, className, children }: LinkPreviewProps) {
  const container = useRef<HTMLDivElement>(null);
  const closeTimer = useRef<number | undefined>(undefined);
  const [hovered, setHovered] = useState<Shown | null>(null);
  const [atCursor, setAtCursor] = useState<Shown | null>(null);
  const shown = hovered ?? atCursor;

  useEffect(() => {
    const update = () => {
      const href = linkAtCursor(editor);
      setAtCursor(
        href && editor.isFocused
          ? place(container.current, href, editor.view.coordsAtPos(editor.state.selection.from))
          : null,
      );
    };
    editor.on('selectionUpdate', update);
    editor.on('focus', update);
    return () => {
      editor.off('selectionUpdate', update);
      editor.off('focus', update);
    };
  }, [editor]);

  const keepOpen = useCallback(() => window.clearTimeout(closeTimer.current), []);
  const closeSoon = useCallback(() => {
    window.clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(() => setHovered(null), LINK_PREVIEW_CLOSE_DELAY_MS);
  }, []);

  useEffect(() => {
    const linkOf = (event: MouseEvent) =>
      event.target instanceof Element ? event.target.closest('a') : null;

    const show = (event: MouseEvent) => {
      const link = linkOf(event);
      const href = link?.getAttribute('href');
      if (!link || !href) return;
      keepOpen();
      // Un enlace que ocupa dos renglones tiene un rectángulo por renglón: se usa el del mouse.
      const line =
        [...link.getClientRects()].find(
          (rect) => event.clientY >= rect.top && event.clientY <= rect.bottom,
        ) ?? link.getBoundingClientRect();
      setHovered(place(container.current, href, line));
    };
    const hide = (event: MouseEvent) => {
      if (linkOf(event)) closeSoon();
    };

    const area = editor.view.dom;
    area.addEventListener('mouseover', show);
    area.addEventListener('mouseout', hide);
    return () => {
      area.removeEventListener('mouseover', show);
      area.removeEventListener('mouseout', hide);
      window.clearTimeout(closeTimer.current);
    };
  }, [editor, keepOpen, closeSoon]);

  return (
    <div
      ref={container}
      className={`relative ${className}`}
      onBlur={(event) => {
        if (!container.current?.contains(event.relatedTarget)) setAtCursor(null);
      }}
    >
      {children}
      {shown && (
        <div
          className="absolute z-10 mt-1"
          style={{ top: shown.top, left: shown.left, maxWidth: `calc(100% - ${shown.left}px)` }}
        >
          <a
            href={shown.href}
            target="_blank"
            rel="noopener noreferrer"
            onMouseEnter={keepOpen}
            onMouseLeave={closeSoon}
            onMouseDown={(event) => event.preventDefault()}
            className="flex min-h-11 items-center gap-2 rounded bg-night-900 px-3 text-ui-sm text-white hover:bg-accent-600"
          >
            <span className="truncate">{shown.href}</span> <ArrowIcon />
            <span className="sr-only">(se abre en otra pestaña)</span>
          </a>
        </div>
      )}
    </div>
  );
}
