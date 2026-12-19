import { Hono } from 'hono';
import type { AppEnv } from '../app-env';

export const assets = new Hono<AppEnv>().all('*', async (c) => {
  const response = await c.env.ASSETS.fetch(c.req.raw);
  return new Response(response.body, response);
});
