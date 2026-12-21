import type { Seccion } from '@shared/content/sections';
import { useOutletContext } from 'react-router';
import type { Resource, ResourceState } from '@/features/admin/useResource';
import type { Me, SectionSummary } from '@/lib/admin-api';

export interface AdminContext {
  me: ResourceState<Me>;
  summary: Resource<SectionSummary[]>;
  markDirty: (seccion: Seccion, dirty: boolean) => void;
}

export const useAdminContext = () => useOutletContext<AdminContext>();
