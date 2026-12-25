import { MAX_BACKUPS } from '../config';
import type { BackupRepository } from '../repositories/backup-repository';
import type { ContentRepository } from '../repositories/content-repository';
import type { MediaRepository } from '../repositories/media-repository';

type BackupStage = 'content' | 'media' | 'cleanup';

export class BackupError extends Error {
  override readonly name = 'BackupError';

  constructor(
    readonly stage: BackupStage,
    cause: unknown,
  ) {
    super(`El respaldo falló en la etapa ${stage}.`, { cause });
  }
}

interface BackupServiceDeps {
  content: Pick<ContentRepository, 'exportSections'>;
  media: Pick<MediaRepository, 'get' | 'list'>;
  backups: BackupRepository;
}

export interface BackupResult {
  sections: number;
  images: number;
}

export function createBackupService({ content, media, backups }: BackupServiceDeps) {
  async function backUpContent(date: Date): Promise<number> {
    const sections = await content.exportSections();
    if (sections.length === 0) {
      throw new Error('No hay ninguna sección guardada.');
    }
    await backups.saveContent(date.toISOString().slice(0, 10), JSON.stringify(sections, null, 2));
    return sections.length;
  }

  async function backUpNewImages(): Promise<number> {
    const saved = new Set(await backups.listMedia());
    const missing = (await media.list()).filter((key) => !saved.has(key));

    for (const key of missing) {
      const image = await media.get(key);
      if (image) {
        await backups.saveMedia(key, image);
      }
    }
    return missing.length;
  }

  return {
    async run(date: Date): Promise<BackupResult> {
      const sections = await during('content', () => backUpContent(date));
      const images = await during('media', backUpNewImages);
      await during('cleanup', () => backups.deleteOldContent(MAX_BACKUPS));
      return { sections, images };
    },
  };
}

async function during<Result>(stage: BackupStage, run: () => Promise<Result>): Promise<Result> {
  try {
    return await run();
  } catch (error) {
    throw new BackupError(stage, error);
  }
}
