import { Hono } from 'hono';
import type { AppEnv } from '../app-env';
import { getRobots } from '../controllers/robots-controller';

export const robots = new Hono<AppEnv>().get('/', getRobots);
