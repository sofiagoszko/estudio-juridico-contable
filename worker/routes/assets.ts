import { Hono } from 'hono';
import type { AppEnv } from '../app-env';
import { servePage } from '../controllers/page-controller';
import { notFound } from '../models/app-error';

export const assets = new Hono<AppEnv>().get('*', servePage).all('*', () => {
  throw notFound();
});
