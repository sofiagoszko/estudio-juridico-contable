import { MEDIDAS_IMAGEN } from '@shared/media';
import { describe, expect, test, vi } from 'vitest';
import {
  type CanvasLike,
  decodeImage,
  type DrawingContext,
  ImageError,
  renderImage,
} from '@/lib/image-processing';
import { CENTER, cropRect, type Size } from '@/utils/image-crop';

const FOTO = { width: 4000, height: 3000 };
const SOURCE = document.createElement('canvas');

const sizeOf = (uso: keyof typeof MEDIDAS_IMAGEN): Size => ({
  width: MEDIDAS_IMAGEN[uso].ancho,
  height: MEDIDAS_IMAGEN[uso].alto,
});

interface FakeCanvasOptions {
  supported?: string[];
  sizeFor?: (quality: number) => number;
}

function fakeCanvas({
  supported = ['image/webp', 'image/jpeg'],
  sizeFor = () => 1000,
}: FakeCanvasOptions = {}) {
  const context: DrawingContext = {
    drawImage: vi.fn(),
    imageSmoothingEnabled: false,
    imageSmoothingQuality: 'low',
  };
  const encodings: { type: string; quality: number }[] = [];
  let canvas: CanvasLike | undefined;

  const createCanvas = ({ width, height }: Size): CanvasLike => {
    canvas = {
      width,
      height,
      getContext: () => context,
      toBlob: (callback, type = 'image/png', quality = 1) => {
        encodings.push({ type, quality });
        const actual = supported.includes(type) ? type : 'image/png';
        callback(new Blob([new Uint8Array(sizeFor(quality))], { type: actual }));
      },
    };
    return canvas;
  };

  return { createCanvas, context, encodings, canvas: () => canvas };
}

describe('renderImage', () => {
  test.each([
    ['portada', 'portada'],
    ['portada-movil', 'portada'],
    ['profesional', 'profesional'],
    ['seo', 'seo'],
  ] as const)('genera %s con su medida exacta', async (uso, cropFor) => {
    const target = sizeOf(uso);
    const reference = sizeOf(cropFor);
    const crop = cropRect(FOTO, reference.width / reference.height, CENTER);
    const fake = fakeCanvas();

    await renderImage(SOURCE, crop, target, 'image/webp', fake);

    expect(fake.canvas()).toMatchObject(target);
    expect(fake.context.drawImage).toHaveBeenCalledWith(
      SOURCE,
      crop.x,
      crop.y,
      crop.width,
      crop.height,
      0,
      0,
      target.width,
      target.height,
    );
    expect(fake.context.imageSmoothingQuality).toBe('high');
  });

  test('la portada y la del celular salen del mismo recorte', async () => {
    const portada = sizeOf('portada');
    const movil = sizeOf('portada-movil');
    const crop = cropRect(FOTO, portada.width / portada.height, { x: 0.2, y: 0.8 });
    const grande = fakeCanvas();
    const chica = fakeCanvas();

    await renderImage(SOURCE, crop, portada, 'image/webp', grande);
    await renderImage(SOURCE, crop, movil, 'image/webp', chica);

    const sourceRect = (fake: ReturnType<typeof fakeCanvas>) =>
      vi.mocked(fake.context.drawImage).mock.calls[0]?.slice(1, 5);
    expect(sourceRect(chica)).toEqual(sourceRect(grande));
    expect(chica.canvas()).toMatchObject(movil);
  });

  test('agranda una foto más chica que la medida final', async () => {
    const portada = sizeOf('portada');
    const crop = cropRect({ width: 1200, height: 500 }, portada.width / portada.height, CENTER);
    const fake = fakeCanvas();

    await renderImage(SOURCE, crop, portada, 'image/webp', fake);

    expect(fake.context.drawImage).toHaveBeenCalledWith(SOURCE, 0, 0, 1200, 500, 0, 0, 1920, 800);
  });

  test('genera WebP si el navegador puede', async () => {
    const blob = await renderImage(
      SOURCE,
      cropRect(FOTO, 4 / 5, CENTER),
      sizeOf('profesional'),
      'image/webp',
      fakeCanvas(),
    );

    expect(blob.type).toBe('image/webp');
  });

  test('si el navegador no genera WebP, usa JPG', async () => {
    const fake = fakeCanvas({ supported: ['image/jpeg'] });

    const blob = await renderImage(
      SOURCE,
      cropRect(FOTO, 4 / 5, CENTER),
      sizeOf('profesional'),
      'image/webp',
      fake,
    );

    expect(blob.type).toBe('image/jpeg');
    expect(fake.encodings.map(({ type }) => type)).toEqual(['image/webp', 'image/jpeg']);
  });

  test('la imagen de SEO se genera en JPG', async () => {
    const fake = fakeCanvas();

    const blob = await renderImage(
      SOURCE,
      cropRect(FOTO, 1200 / 630, CENTER),
      sizeOf('seo'),
      'image/jpeg',
      fake,
    );

    expect(blob.type).toBe('image/jpeg');
    expect(fake.encodings).toEqual([{ type: 'image/jpeg', quality: 0.85 }]);
  });

  test('baja la calidad hasta que la imagen entra en el límite', async () => {
    const fake = fakeCanvas({ sizeFor: (quality) => (quality > 0.7 ? 3000 : 1500) });

    const blob = await renderImage(
      SOURCE,
      cropRect(FOTO, 4 / 5, CENTER),
      sizeOf('profesional'),
      'image/webp',
      { ...fake, maxBytes: 2000, qualities: [0.85, 0.75, 0.6] },
    );

    expect(blob.size).toBe(1500);
    expect(fake.encodings.map(({ quality }) => quality)).toEqual([0.85, 0.75, 0.6]);
  });

  test('si no entra con ninguna calidad, avisa', async () => {
    const fake = fakeCanvas({ sizeFor: () => 3000 });

    await expect(
      renderImage(SOURCE, cropRect(FOTO, 4 / 5, CENTER), sizeOf('profesional'), 'image/webp', {
        ...fake,
        maxBytes: 2000,
      }),
    ).rejects.toMatchObject({ problem: 'too-large' });
  });

  test('si el navegador no genera ni WebP ni JPG, avisa', async () => {
    await expect(
      renderImage(
        SOURCE,
        cropRect(FOTO, 4 / 5, CENTER),
        sizeOf('profesional'),
        'image/webp',
        fakeCanvas({ supported: [] }),
      ),
    ).rejects.toMatchObject({ problem: 'unsupported' });
  });
});

describe('decodeImage', () => {
  test('un archivo que el navegador no puede leer no es una imagen', async () => {
    const error: unknown = await decodeImage(new Blob(['%PDF-1.7']), () =>
      Promise.reject(new DOMException('No se pudo leer', 'InvalidStateError')),
    ).catch((reason: unknown) => reason);

    expect(error).toBeInstanceOf(ImageError);
    expect(error).toMatchObject({ problem: 'not-image' });
  });
});
