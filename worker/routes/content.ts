import { Hono } from 'hono';
import type { AppEnv } from '../app-env';
import { getPublicContent } from '../controllers/content-controller';
import { edgeCache } from '../middlewares/edge-cache';

export const content = new Hono<AppEnv>().get('/', edgeCache(), getPublicContent);
