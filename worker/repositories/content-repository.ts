import type { Content } from '@shared/content/schema';
import { MAX_VERSIONS } from '../config';
import { conflict } from '../models/app-error';
import type { StoredContent, VersionMetadata } from '../models/content-version';

const CURRENT_KEY = 'content:current';
const VERSION_PREFIX = 'content:v:';

export type ContentRepository = ReturnType<typeof createContentRepository>;

export function createContentRepository(kv: KVNamespace, now = () => new Date()) {
  const getCurrent = () => kv.get<StoredContent>(CURRENT_KEY, 'json');

  async function listNewestFirst() {
    const { keys } = await kv.list<VersionMetadata>({ prefix: VERSION_PREFIX });
    return keys.reverse();
  }

  async function deleteOldVersions() {
    const keys = await listNewestFirst();
    await Promise.all(keys.slice(MAX_VERSIONS).map(({ name }) => kv.delete(name)));
  }

  async function save(
    content: Content,
    expectedVersionId: string | null,
    updatedBy: string,
  ): Promise<string> {
    const current = await getCurrent();

    if (current && JSON.stringify(current.content) === JSON.stringify(content)) {
      return current.versionId;
    }
    if (expectedVersionId !== (current?.versionId ?? null)) {
      throw conflict('Otra persona guardó cambios. Recargá para ver la última versión.');
    }

    const metadata: VersionMetadata = {
      versionId: crypto.randomUUID(),
      updatedAt: now().toISOString(),
      updatedBy,
    };
    const document = JSON.stringify({ ...metadata, content } satisfies StoredContent);

    await kv.put(`${VERSION_PREFIX}${metadata.updatedAt}:${metadata.versionId}`, document, {
      metadata,
    });
    await kv.put(CURRENT_KEY, document);

    try {
      await deleteOldVersions();
    } catch {
      // El contenido ya está publicado: la limpieza se completa en el próximo guardado.
    }
    return metadata.versionId;
  }

  async function listVersions(limit: number): Promise<VersionMetadata[]> {
    const keys = await listNewestFirst();
    return keys.slice(0, limit).flatMap(({ metadata }) => metadata ?? []);
  }

  return { getCurrent, save, listVersions };
}
