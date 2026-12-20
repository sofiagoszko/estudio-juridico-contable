import { Hono } from 'hono';
import type { AppEnv } from '../app-env';
import { servePage } from '../controllers/page-controller';

export const assets = new Hono<AppEnv>().all('*', servePage);
