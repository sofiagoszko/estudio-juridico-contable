import { Hono } from 'hono';
import type { AppEnv } from '../app-env';
import { getPublicContent } from '../controllers/content-controller';

export const content = new Hono<AppEnv>().get('/', getPublicContent);
