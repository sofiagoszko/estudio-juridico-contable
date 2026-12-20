import { CLAVE_IMAGEN } from '@shared/content/schema';
import { MEDIA_TYPES } from '../config';
import { badRequest, notFound } from '../models/app-error';
import type { MediaRepository } from '../repositories/media-repository';

export interface Image {
  body: ReadableStream;
  contentType: string;
  etag: string;
}

export function createMediaService(repository: MediaRepository) {
  return {
    async getImage(key: string): Promise<Image> {
      const contentType = MEDIA_TYPES.get(key.slice(key.lastIndexOf('.') + 1));
      if (!CLAVE_IMAGEN.test(key) || !contentType) {
        throw badRequest('La dirección de la imagen no es válida.');
      }

      const object = await repository.get(key);
      if (!object) {
        throw notFound('No encontramos esa imagen.');
      }
      return { body: object.body, contentType, etag: object.httpEtag };
    },
  };
}
