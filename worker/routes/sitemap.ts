import { Hono } from 'hono';
import type { AppEnv } from '../app-env';
import { getSitemap } from '../controllers/sitemap-controller';

export const sitemap = new Hono<AppEnv>().get('/', getSitemap);
