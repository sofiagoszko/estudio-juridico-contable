import type { Content, PublicContent } from '@shared/content/schema';
import {
  type DatosSecciones,
  SECCIONES,
  type Seccion,
  seccionSchemas,
} from '@shared/content/sections';
import { MAX_VERSIONS } from '../config';
import type { LegalVersions } from '../models/acceptance';
import { toPublicContent } from '../models/content-sections';
import { exampleContent } from '../models/example-content';
import type { AllSections } from '../models/section-version';
import { parseOrThrow } from '../models/validation';
import type { ContentRepository } from '../repositories/content-repository';
import type { NameFor } from './admin-names';

export function createContentService(repository: ContentRepository, nameFor: NameFor = () => null) {
  const nameOrEmail = (email: string) => nameFor(email) ?? email;

  return {
    async getPublished(): Promise<PublicContent> {
      return toPublicContent(sectionData(await repository.getAll()));
    },

    async getSeoOrDefault(): Promise<Content['seo']> {
      try {
        const { data } = await repository.getSection('seo');
        const seo = seccionSchemas.seo.safeParse(data);
        return seo.success ? seo.data : exampleContent.seo;
      } catch {
        return exampleContent.seo;
      }
    },

    async getPortadaOrNull(): Promise<Content['portada'] | null> {
      try {
        const { data } = await repository.getSection('portada');
        return seccionSchemas.portada.safeParse(data).data ?? null;
      } catch {
        return null;
      }
    },

    async getLegalVersionsOrNull(): Promise<LegalVersions | null> {
      try {
        const [privacidad, avisoLegal] = await Promise.all([
          repository.getSection('privacidad'),
          repository.getSection('aviso-legal'),
        ]);
        return {
          privacidad: privacidad.meta?.updatedAt ?? null,
          avisoLegal: avisoLegal.meta?.updatedAt ?? null,
        };
      } catch {
        return null;
      }
    },

    async getAdminSections() {
      const all = await repository.getAll();
      return SECCIONES.map((seccion) => ({
        seccion,
        data: all[seccion].data,
        hash: all[seccion].hash,
      }));
    },

    async getAdminSection(seccion: Seccion) {
      const { data, hash } = await repository.getSection(seccion);
      return { seccion, data, hash };
    },

    async saveSection(seccion: Seccion, data: unknown, expectedHash: string, updatedBy: string) {
      return repository.saveSection(
        seccion,
        parseOrThrow(seccionSchemas[seccion], data),
        expectedHash,
        updatedBy,
      );
    },

    async listVersions(seccion?: Seccion) {
      const limit = seccion ? MAX_VERSIONS : MAX_VERSIONS * SECCIONES.length;
      const versions = await repository.listVersions(seccion, limit);
      return versions.map((version) => ({ ...version, updatedBy: nameOrEmail(version.updatedBy) }));
    },

    async getSummary() {
      const summary = await repository.getSummary();
      return summary.map(({ seccion, meta }) => ({
        seccion,
        updatedAt: meta?.updatedAt ?? null,
        updatedBy: meta ? nameOrEmail(meta.updatedBy) : null,
      }));
    },
  };
}

function sectionData(all: AllSections): DatosSecciones {
  return {
    portada: all.portada.data,
    'servicios-juridicos': all['servicios-juridicos'].data,
    'servicios-contables': all['servicios-contables'].data,
    nosotras: all.nosotras.data,
    profesionales: all.profesionales.data,
    'contacto-footer': all['contacto-footer'].data,
    seo: all.seo.data,
    privacidad: all.privacidad.data,
    'aviso-legal': all['aviso-legal'].data,
  };
}
