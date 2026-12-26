import { useState } from 'react';
import type { Area } from '@shared/content/schema';
import { Link } from '@/components/Link';
import { ANCHORS, sectionHref, type ServiceGroup } from '@/features/layout/navigation';
import { ServicesDropdown } from '@/features/layout/ServicesDropdown';

interface DesktopNavProps {
  groups: ServiceGroup[];
}

export function DesktopNav({ groups }: DesktopNavProps) {
  const [openArea, setOpenArea] = useState<Area | null>(null);

  const handleOpenChange = (area: Area, open: boolean) =>
    setOpenArea((current) => {
      if (open) return area;
      return current === area ? null : current;
    });

  return (
    <nav aria-label="Principal" className="hidden lg:block">
      <ul className="flex items-center gap-8">
        <li>
          <Link variant="nav" href={sectionHref(ANCHORS.home)}>
            Inicio
          </Link>
        </li>
        {groups.map((group) => (
          <li key={group.area}>
            <ServicesDropdown
              group={group}
              open={openArea === group.area}
              onOpenChange={(open) => handleOpenChange(group.area, open)}
            />
          </li>
        ))}
        <li>
          <Link variant="nav" href={sectionHref(ANCHORS.about)}>
            Sobre nosotras
          </Link>
        </li>
        <li>
          <Link variant="nav" href={sectionHref(ANCHORS.contact)}>
            Contacto
          </Link>
        </li>
      </ul>
    </nav>
  );
}
