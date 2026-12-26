import type { DatosSecciones, Seccion } from '@shared/content/sections';

export interface SectionMetadata {
  versionId: string;
  updatedAt: string;
  updatedBy: string;
  seccion: Seccion;
}

export interface StoredSection<S extends Seccion> extends SectionMetadata {
  seccion: S;
  hash: string;
  data: DatosSecciones[S];
}

export interface SectionState<S extends Seccion> {
  data: DatosSecciones[S];
  hash: string;
  meta: SectionMetadata | null;
}

export type AllSections = { [S in Seccion]: SectionState<S> };
