import { Hono } from 'hono';
import type { AppEnv } from '../app-env';
import { getMedia } from '../controllers/media-controller';

export const media = new Hono<AppEnv>().get('/*', getMedia);
