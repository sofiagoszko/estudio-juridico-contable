import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { defineMiddleware } from 'hono/handler';
import type { AdminEnv } from '../app-env';
import { MAX_CONTENT_BYTES } from '../config';
import { getMe } from '../controllers/admin-controller';
import {
  getAdminContent,
  getSummary,
  listVersions,
  saveSection,
} from '../controllers/content-controller';
import { accessAuth } from '../middlewares/access-auth';
import { requireJson } from '../middlewares/csrf';
import { validateQuery } from '../middlewares/validate-query';
import { validateSection } from '../middlewares/validate-section';
import { payloadTooLarge } from '../models/app-error';
import { versionsQuerySchema } from '../models/versions-query';

const noStore = defineMiddleware<AdminEnv>(async (c, next) => {
  await next();
  c.header('Cache-Control', 'no-store');
});

const contentLimit = bodyLimit({
  maxSize: MAX_CONTENT_BYTES,
  onError: () => {
    throw payloadTooLarge();
  },
});

export const admin = new Hono<AdminEnv>()
  .use(noStore, accessAuth(), requireJson)
  .get('/me', getMe)
  .get('/content', getAdminContent)
  .get('/resumen', getSummary)
  .put('/content/:seccion', contentLimit, validateSection, saveSection)
  .get('/versions', validateQuery(versionsQuerySchema), listVersions);
