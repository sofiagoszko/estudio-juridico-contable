import { BACKUP_CONTENT_PREFIX, BACKUP_MEDIA_PREFIX } from '../config';
import { listKeys } from './r2-keys';

export type BackupRepository = ReturnType<typeof createBackupRepository>;

export function createBackupRepository(bucket: R2Bucket) {
  return {
    async saveContent(day: string, document: string) {
      await bucket.put(`${BACKUP_CONTENT_PREFIX}${day}.json`, document, {
        httpMetadata: { contentType: 'application/json' },
      });
    },

    async listMedia(): Promise<string[]> {
      const keys = await listKeys(bucket, BACKUP_MEDIA_PREFIX);
      return keys.map((key) => key.slice(BACKUP_MEDIA_PREFIX.length));
    },

    async saveMedia(key: string, { body, httpMetadata }: R2ObjectBody) {
      await bucket.put(`${BACKUP_MEDIA_PREFIX}${key}`, body, { httpMetadata });
    },

    async deleteOldContent(keep: number) {
      const keys = await listKeys(bucket, BACKUP_CONTENT_PREFIX);
      const old = keys.sort().slice(0, -keep);
      if (old.length > 0) {
        await bucket.delete(old);
      }
    },
  };
}
