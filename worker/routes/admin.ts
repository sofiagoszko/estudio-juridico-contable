import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { defineMiddleware } from 'hono/handler';
import type { AdminEnv } from '../app-env';
import { MAX_CONTENT_BYTES } from '../config';
import { getAdminContent, listVersions, saveContent } from '../controllers/content-controller';
import { accessAuth } from '../middlewares/access-auth';
import { requireJson } from '../middlewares/csrf';
import { validateJson } from '../middlewares/validate-json';
import { payloadTooLarge } from '../models/app-error';
import { saveContentSchema } from '../models/save-content';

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
  .get('/content', getAdminContent)
  .put('/content', contentLimit, validateJson(saveContentSchema), saveContent)
  .get('/versions', listVersions);
