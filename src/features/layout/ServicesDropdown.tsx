import { useEffect, useRef, type FocusEvent, type MouseEvent, type PointerEvent } from 'react';
import { ChevronIcon } from '@/components/icons';
import { LINK_STYLES } from '@/components/link-styles';
import { DROPDOWN_CLOSE_DELAY_MS, DROPDOWN_IGNORE_CLICK_AFTER_HOVER_MS } from '@/config';
import { sectionHref, serviceAnchor, type ServiceGroup } from '@/features/layout/navigation';
import { useClickOutside } from '@/hooks/useClickOutside';
import { useEscapeKey } from '@/hooks/useEscapeKey';

interface ServicesDropdownProps {
  group: ServiceGroup;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ServicesDropdown({ group, open, onOpenChange }: ServicesDropdownProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const openedByHoverAt = useRef(-Infinity);
  const panelId = `desplegable-${group.area}`;

  useEffect(() => () => clearTimeout(closeTimer.current), []);

  useClickOutside(containerRef, open, () => onOpenChange(false));
  useEscapeKey(open, () => {
    if (containerRef.current?.contains(document.activeElement)) buttonRef.current?.focus();
    onOpenChange(false);
  });

  const handlePointerEnter = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse') return;
    clearTimeout(closeTimer.current);
    if (open) return;
    openedByHoverAt.current = event.timeStamp;
    onOpenChange(true);
  };

  const handlePointerLeave = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse') return;
    closeTimer.current = setTimeout(() => {
      if (!panelRef.current?.contains(document.activeElement)) onOpenChange(false);
    }, DROPDOWN_CLOSE_DELAY_MS);
  };

  const handleClick = (event: MouseEvent) => {
    const justOpenedByHover =
      open && event.timeStamp - openedByHoverAt.current < DROPDOWN_IGNORE_CLICK_AFTER_HOVER_MS;

    if (!justOpenedByHover) onOpenChange(!open);
  };

  const handleBlur = (event: FocusEvent) => {
    if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) {
      onOpenChange(false);
    }
  };

  return (
    <div
      ref={containerRef}
      className="relative"
      onPointerEnter={handlePointerEnter}
      onPointerLeave={handlePointerLeave}
      onBlur={handleBlur}
    >
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={handleClick}
        className={LINK_STYLES.nav}
      >
        {group.label}
        <ChevronIcon />
      </button>
      <div
        ref={panelRef}
        id={panelId}
        hidden={!open}
        className="on-light absolute top-full -left-4 w-82.5 pt-3.5"
      >
        <ul className="rounded border border-line bg-white p-2 shadow-menu">
          {group.services.map((service) => (
            <li key={service.id}>
              <a
                href={sectionHref(serviceAnchor(service))}
                onClick={() => onOpenChange(false)}
                className="flex min-h-16 flex-col justify-center rounded px-4 py-2 text-base no-underline transition-colors hover:bg-mist-100"
              >
                <span className="font-semibold text-night-900">{service.titulo}</span>
                <span className="text-ui-sm leading-normal text-ink-600">
                  {service.resumenMenu}
                </span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
