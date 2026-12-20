import ejemplo from '@shared/content/ejemplo.json';
import { contentSchema } from '@shared/content/schema';
import { MAX_VERSIONS } from '../config';
import type { PublishedContent } from '../models/content-version';
import { parseOrThrow } from '../models/validation';
import type { ContentRepository } from '../repositories/content-repository';

export function createContentService(repository: ContentRepository) {
  return {
    async getPublished(): Promise<PublishedContent> {
      const current = await repository.getCurrent();

      return current
        ? { versionId: current.versionId, content: current.content }
        : { versionId: null, content: contentSchema.parse(ejemplo) };
    },

    async save(content: unknown, expectedVersionId: string | null, updatedBy: string) {
      return repository.save(parseOrThrow(contentSchema, content), expectedVersionId, updatedBy);
    },

    listVersions: () => repository.listVersions(MAX_VERSIONS),
  };
}
