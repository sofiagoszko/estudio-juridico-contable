import { USOS_IMAGEN } from '@shared/media';
import * as z from 'zod';

export const mediaUploadQuerySchema = z.object({
  uso: z.enum(USOS_IMAGEN, { error: 'No sabemos para qué es esta imagen. Volvé a subirla.' }),
});

export type MediaUploadQuery = z.output<typeof mediaUploadQuerySchema>;
