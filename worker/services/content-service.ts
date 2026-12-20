import ejemplo from '@shared/content/ejemplo.json';
import { type Content, contentSchema } from '@shared/content/schema';
import { MAX_VERSIONS } from '../config';
import type { PublishedContent } from '../models/content-version';
import { parseOrThrow } from '../models/validation';
import type { ContentRepository } from '../repositories/content-repository';

const example = contentSchema.parse(ejemplo);

export function createContentService(repository: ContentRepository) {
  return {
    async getPublished(): Promise<PublishedContent> {
      const current = await repository.getCurrent();

      return current
        ? { versionId: current.versionId, content: current.content }
        : { versionId: null, content: example };
    },

    async getSeoOrDefault(): Promise<Content['seo']> {
      try {
        const current = await repository.getCurrent();
        const seo = contentSchema.shape.seo.safeParse(current?.content.seo);
        return seo.success ? seo.data : example.seo;
      } catch {
        return example.seo;
      }
    },

    async save(content: unknown, expectedVersionId: string | null, updatedBy: string) {
      return repository.save(parseOrThrow(contentSchema, content), expectedVersionId, updatedBy);
    },

    listVersions: () => repository.listVersions(MAX_VERSIONS),
  };
}
