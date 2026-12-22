import { MAX_IMAGEN_BYTES } from '@shared/media';
import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { defineMiddleware } from 'hono/handler';
import type { AdminEnv } from '../app-env';
import { MAX_CONTENT_BYTES } from '../config';
import { getMe, getSupport } from '../controllers/admin-controller';
import {
  getAdminContent,
  getAdminSection,
  getSummary,
  listVersions,
  saveSection,
} from '../controllers/content-controller';
import { uploadMedia } from '../controllers/media-controller';
import { accessAuth } from '../middlewares/access-auth';
import { requireImage, requireJson } from '../middlewares/csrf';
import { validateQuery } from '../middlewares/validate-query';
import { validateSection, validateSectionParam } from '../middlewares/validate-section';
import { payloadTooLarge } from '../models/app-error';
import { mediaUploadQuerySchema } from '../models/media-upload';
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

const mediaLimit = bodyLimit({
  maxSize: MAX_IMAGEN_BYTES,
  onError: () => {
    throw payloadTooLarge('La imagen pesa más de 2 MB. Elegí otra foto y probá de nuevo.');
  },
});

export const admin = new Hono<AdminEnv>()
  .use(noStore, accessAuth())
  .get('/me', getMe)
  .get('/soporte', getSupport)
  .get('/content', getAdminContent)
  .get('/content/:seccion', validateSectionParam, getAdminSection)
  .get('/resumen', getSummary)
  .put('/content/:seccion', requireJson, contentLimit, validateSection, saveSection)
  .get('/versions', validateQuery(versionsQuerySchema), listVersions)
  .post('/media', requireImage, mediaLimit, validateQuery(mediaUploadQuerySchema), uploadMedia);
