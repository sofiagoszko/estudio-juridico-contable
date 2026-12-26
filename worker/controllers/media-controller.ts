import type { Context } from 'hono';
import type { AdminEnv, AppEnv } from '../app-env';
import { IMMUTABLE_CACHE_CONTROL, MEDIA_PREFIX } from '../config';
import type { MediaUploadQuery } from '../models/media-upload';
import { createMediaRepository } from '../repositories/media-repository';
import { createMediaService } from '../services/media-service';

const mediaService = ({ MEDIA }: Env) => createMediaService(createMediaRepository(MEDIA));

export async function getMedia(c: Context<AppEnv>) {
  const key = c.req.path.slice(MEDIA_PREFIX.length);
  const image = await mediaService(c.env).getImage(key);

  return c.body(image.body, 200, {
    'Content-Type': image.contentType,
    'Cache-Control': IMMUTABLE_CACHE_CONTROL,
    ETag: image.etag,
  });
}

export async function uploadMedia(
  c: Context<AdminEnv, string, { out: { query: MediaUploadQuery } }>,
) {
  const bytes = new Uint8Array(await c.req.arrayBuffer());
  const clave = await mediaService(c.env).saveImage(c.req.valid('query').uso, bytes);

  return c.json({ clave }, 201);
}
