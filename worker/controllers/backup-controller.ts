import { createBackupRepository } from '../repositories/backup-repository';
import { createContentRepository } from '../repositories/content-repository';
import { createMediaRepository } from '../repositories/media-repository';
import { BackupError, createBackupService } from '../services/backup-service';

export async function runDailyBackup(
  { scheduledTime }: Pick<ScheduledController, 'scheduledTime'>,
  { CONTENT, MEDIA, BACKUPS, ENVIRONMENT }: Env,
): Promise<void> {
  const service = createBackupService({
    content: createContentRepository(CONTENT),
    media: createMediaRepository(MEDIA),
    backups: createBackupRepository(BACKUPS),
  });

  let errorCode: string;
  try {
    const result = await service.run(new Date(scheduledTime));
    console.log(JSON.stringify({ event: 'backup', ...result }));
    return;
  } catch (error) {
    if (ENVIRONMENT === 'local') {
      console.error(error);
    }
    errorCode = error instanceof BackupError ? `backup_${error.stage}_failed` : 'backup_failed';
  }

  console.error(JSON.stringify({ event: 'backup', errorCode }));
  throw new Error(errorCode);
}
