import type { Context } from 'hono';
import type { AdminEnv, AppEnv } from '../app-env';
import type { SaveContentInput } from '../models/save-content';
import { createContentRepository } from '../repositories/content-repository';
import { createContentService } from '../services/content-service';

const serviceFor = ({ CONTENT }: Env) => createContentService(createContentRepository(CONTENT));

export async function getPublicContent(c: Context<AppEnv>) {
  const { content } = await serviceFor(c.env).getPublished();

  c.header('Cache-Control', 'public, max-age=30');
  return c.json(content);
}

export async function getAdminContent(c: Context<AdminEnv>) {
  return c.json(await serviceFor(c.env).getPublished());
}

export async function saveContent(
  c: Context<AdminEnv, string, { out: { json: SaveContentInput } }>,
) {
  const { versionId, content } = c.req.valid('json');

  return c.json({
    versionId: await serviceFor(c.env).save(content, versionId, c.get('userEmail')),
  });
}

export async function listVersions(c: Context<AdminEnv>) {
  return c.json({ versions: await serviceFor(c.env).listVersions() });
}
