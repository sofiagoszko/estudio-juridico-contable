import { CLAVE_IMAGEN } from '@shared/content/schema';
import { MEDIDAS_IMAGEN, type UsoImagen } from '@shared/media';
import { MEDIA_TYPES } from '../config';
import { badRequest, notFound } from '../models/app-error';
import { readImageHeader } from '../models/image-header';
import type { MediaRepository } from '../repositories/media-repository';

export interface Image {
  body: ReadableStream;
  contentType: string;
  etag: string;
}

interface MediaServiceDeps {
  newId?: () => string;
}

export function createMediaService(
  repository: MediaRepository,
  { newId = () => crypto.randomUUID() }: MediaServiceDeps = {},
) {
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

    async saveImage(uso: UsoImagen, bytes: Uint8Array): Promise<string> {
      const header = readImageHeader(bytes);
      const contentType = header && MEDIA_TYPES.get(header.type);
      if (!header || !contentType) {
        throw badRequest(
          'El archivo no es una imagen JPG o WebP. Elegí una foto y probá de nuevo.',
        );
      }

      const { ancho, alto } = MEDIDAS_IMAGEN[uso];
      if (header.width !== ancho || header.height !== alto) {
        throw badRequest(
          `La imagen tiene que medir ${ancho} × ${alto} píxeles. Volvé a elegir la foto.`,
        );
      }

      const key = `${uso}/${newId()}.${header.type}`;
      await repository.put(key, bytes, contentType);
      return key;
    },
  };
}
