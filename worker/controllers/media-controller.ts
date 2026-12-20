import type { Context } from 'hono';
import type { AppEnv } from '../app-env';
import { MEDIA_CACHE_CONTROL, MEDIA_PREFIX } from '../config';
import { createMediaRepository } from '../repositories/media-repository';
import { createMediaService } from '../services/media-service';

export async function getMedia(c: Context<AppEnv>) {
  const key = c.req.path.slice(MEDIA_PREFIX.length);
  const image = await createMediaService(createMediaRepository(c.env.MEDIA)).getImage(key);

  return c.body(image.body, 200, {
    'Content-Type': image.contentType,
    'Cache-Control': MEDIA_CACHE_CONTROL,
    ETag: image.etag,
  });
}
