import { useEffect, useEffectEvent, useRef, useState, type RefObject } from 'react';
import type { Profesional } from '@shared/content/schema';
import { profesionalDeArea, whatsappDeProfesional } from '@shared/whatsapp';
import { ButtonLink } from '@/components/ButtonLink';
import { ChevronIcon, CloseIcon, MenuIcon, WhatsappIcon } from '@/components/icons';
import { LINK_STYLES } from '@/components/link-styles';
import {
  ANCHORS,
  sectionHref,
  serviceAnchor,
  type ServiceGroup,
} from '@/features/layout/navigation';
import { useEscapeKey } from '@/hooks/useEscapeKey';
import { useFocusTrap } from '@/hooks/useFocusTrap';
import { useScrollLock } from '@/hooks/useScrollLock';

const PANEL_ID = 'menu-movil';

const ROW =
  'flex min-h-14 w-full cursor-pointer items-center justify-between border-b border-line-soft px-gutter text-left text-lg font-semibold text-night-900 no-underline focus-visible:-outline-offset-3';

const WHATSAPP_BUTTONS = [
  { area: 'juridica', label: 'Comunicate con el área legal' },
  { area: 'contable', label: 'Comunicate con el área contable' },
] as const;

interface MobileMenuProps {
  groups: ServiceGroup[];
  professionals: Profesional[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function MobileMenu({ groups, professionals, open, onOpenChange }: MobileMenuProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const close = () => onOpenChange(false);

  useScrollLock(open);
  useFocusTrap(containerRef, open);
  useCloseWhenHidden(containerRef, open, close);
  useEscapeKey(open, () => {
    close();
    buttonRef.current?.focus();
  });

  return (
    <div ref={containerRef} className="lg:hidden">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={PANEL_ID}
        onClick={() => onOpenChange(!open)}
        className={LINK_STYLES.nav}
      >
        {open ? <CloseIcon /> : <MenuIcon />}
        {open ? 'Cerrar' : 'Menú'}
      </button>
      <nav
        id={PANEL_ID}
        aria-label="Principal"
        hidden={!open}
        className="on-light fixed inset-x-0 top-header bottom-0 flex flex-col overflow-auto overscroll-contain bg-white"
      >
        <a href={sectionHref(ANCHORS.home)} onClick={close} className={ROW}>
          Inicio
        </a>
        {groups.map((group) => (
          <ServicesAccordion key={group.area} group={group} onSelect={close} />
        ))}
        <a href={sectionHref(ANCHORS.about)} onClick={close} className={ROW}>
          Sobre nosotras
        </a>
        <a href={sectionHref(ANCHORS.contact)} onClick={close} className={ROW}>
          Contacto
        </a>
        <div className="mt-auto flex flex-col gap-3 bg-mist-100 px-gutter py-6">
          <ButtonLink href={sectionHref(ANCHORS.contact)} onClick={close}>
            Consultanos
          </ButtonLink>
          {WHATSAPP_BUTTONS.map(({ area, label }) => (
            <ButtonLink
              key={area}
              variant="secondary"
              href={whatsappDeProfesional(profesionalDeArea(professionals, area))}
              aria-label={`${label} por WhatsApp`}
            >
              <WhatsappIcon />
              {label}
            </ButtonLink>
          ))}
        </div>
      </nav>
    </div>
  );
}

interface ServicesAccordionProps {
  group: ServiceGroup;
  onSelect: () => void;
}

function ServicesAccordion({ group, onSelect }: ServicesAccordionProps) {
  const [expanded, setExpanded] = useState(false);
  const listId = `acordeon-${group.area}`;

  return (
    <>
      <button
        type="button"
        aria-expanded={expanded}
        aria-controls={listId}
        onClick={() => setExpanded(!expanded)}
        className={`${ROW} aria-expanded:border-transparent`}
      >
        {group.label}
        <ChevronIcon />
      </button>
      <ul id={listId} hidden={!expanded} className="border-b border-line-soft pb-2">
        {group.services.map((service) => (
          <li key={service.id}>
            <a
              href={sectionHref(serviceAnchor(service))}
              onClick={onSelect}
              className="flex min-h-12 items-center pr-gutter pl-9 text-[1.0625rem] text-ink-900 no-underline transition-colors hover:bg-mist-100 focus-visible:-outline-offset-3"
            >
              {service.titulo}
            </a>
          </li>
        ))}
      </ul>
    </>
  );
}

function useCloseWhenHidden(ref: RefObject<HTMLElement | null>, open: boolean, close: () => void) {
  const closeIfHidden = useEffectEvent(() => {
    if (ref.current && getComputedStyle(ref.current).display === 'none') close();
  });

  useEffect(() => {
    if (!open) return;
    const listener = () => closeIfHidden();

    window.addEventListener('resize', listener);
    return () => window.removeEventListener('resize', listener);
  }, [open]);
}
