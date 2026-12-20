import type { Context } from 'hono';
import type { AppEnv } from '../app-env';
import { ROBOTS_TXT_BLOCK_ALL, ROBOTS_TXT_PRODUCTION } from '../config';

export function getRobots(c: Context<AppEnv>) {
  return c.text(c.env.ENVIRONMENT === 'production' ? ROBOTS_TXT_PRODUCTION : ROBOTS_TXT_BLOCK_ALL);
}
