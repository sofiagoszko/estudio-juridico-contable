import type { Context } from 'hono';
import type { Seccion } from '@shared/content/sections';
import type { AdminEnv, AppEnv } from '../app-env';
import { CONTENT_CACHE_CONTROL } from '../config';
import type { SaveSectionInput } from '../middlewares/validate-section';
import type { VersionsQuery } from '../models/versions-query';
import {
  createContentRepository,
  createPublicContentRepository,
} from '../repositories/content-repository';
import { createContentService } from '../services/content-service';
import { adminNamesFor } from './admin-controller';

const publicService = (env: Env) => createContentService(createPublicContentRepository(env));

const adminService = (c: Context<AdminEnv>) =>
  createContentService(createContentRepository(c.env.CONTENT), adminNamesFor(c));

export async function getPublicContent(c: Context<AppEnv>) {
  const content = await publicService(c.env).getPublished();

  c.header('Cache-Control', CONTENT_CACHE_CONTROL);
  return c.json(content);
}

export async function getAdminContent(c: Context<AdminEnv>) {
  return c.json({ secciones: await adminService(c).getAdminSections() });
}

export async function getAdminSection(
  c: Context<AdminEnv, string, { out: { param: { seccion: Seccion } } }>,
) {
  return c.json(await adminService(c).getAdminSection(c.req.valid('param').seccion));
}

export async function getSummary(c: Context<AdminEnv>) {
  return c.json({ secciones: await adminService(c).getSummary() });
}

export async function saveSection(
  c: Context<AdminEnv, string, { out: { json: SaveSectionInput } }>,
) {
  const { seccion, hash, data } = c.req.valid('json');

  return c.json({
    hash: await adminService(c).saveSection(seccion, data, hash, c.get('userEmail')),
  });
}

export async function listVersions(
  c: Context<AdminEnv, string, { out: { query: VersionsQuery } }>,
) {
  const { seccion } = c.req.valid('query');
  return c.json({ versions: await adminService(c).listVersions(seccion) });
}
