import type { Area } from '@shared/content/schema';
import { type KeyboardEvent, type ReactNode, useId } from 'react';
import { ErrorIcon } from '@/components/icons';
import { CONTACT_AREAS } from '@/config';

interface AreaTabsProps {
  label: string;
  active: Area;
  onSelect: (area: Area) => void;
  hasErrors: (area: Area) => boolean;
  renderPanel: (area: Area) => ReactNode;
}

const TAB =
  '-mb-px inline-flex min-h-11 cursor-pointer items-center gap-2 border-b-3 border-transparent px-4 text-ui font-semibold text-ink-600 hover:text-night-900 aria-selected:border-night-900 aria-selected:text-night-900';

export function AreaTabs({ label, active, onSelect, hasErrors, renderPanel }: AreaTabsProps) {
  const id = useId();
  const tabId = (area: Area) => `${id}-${area}-tab`;
  const panelId = (area: Area) => `${id}-${area}-panel`;

  const moveWithKeys = (event: KeyboardEvent<HTMLButtonElement>) => {
    const index = CONTACT_AREAS.findIndex(({ area }) => area === active);
    const last = CONTACT_AREAS.length - 1;
    const moves: Record<string, number> = {
      ArrowRight: index === last ? 0 : index + 1,
      ArrowLeft: index === 0 ? last : index - 1,
      Home: 0,
      End: last,
    };
    const next = CONTACT_AREAS[moves[event.key] ?? -1]?.area;
    if (!next) return;
    event.preventDefault();
    onSelect(next);
    document.getElementById(tabId(next))?.focus();
  };

  return (
    <div className="flex flex-col gap-8">
      <div role="tablist" aria-label={label} className="flex flex-wrap border-b border-line">
        {CONTACT_AREAS.map(({ area, title }) => (
          <button
            key={area}
            type="button"
            role="tab"
            id={tabId(area)}
            aria-selected={area === active}
            aria-controls={panelId(area)}
            tabIndex={area === active ? 0 : -1}
            onClick={() => onSelect(area)}
            onKeyDown={moveWithKeys}
            className={TAB}
          >
            {title}
            {hasErrors(area) && (
              <>
                {' '}
                <span className="text-error-700">
                  <ErrorIcon />
                </span>
                <span className="sr-only">(con datos para corregir)</span>
              </>
            )}
          </button>
        ))}
      </div>
      {CONTACT_AREAS.map(({ area }) => (
        <div
          key={area}
          role="tabpanel"
          id={panelId(area)}
          aria-labelledby={tabId(area)}
          hidden={area !== active}
        >
          {renderPanel(area)}
        </div>
      ))}
    </div>
  );
}
