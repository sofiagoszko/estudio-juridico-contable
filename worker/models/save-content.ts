import { contentSchema } from '@shared/content/schema';
import * as z from 'zod';

const VERSION_ID_ERROR = 'Falta indicar sobre qué versión se editó. Recargá la página.';

export const saveContentSchema = z.object(
  {
    versionId: z.uuid({ error: VERSION_ID_ERROR }).nullable(),
    content: contentSchema,
  },
  { error: 'Los datos enviados no son válidos.' },
);

export type SaveContentInput = z.output<typeof saveContentSchema>;
