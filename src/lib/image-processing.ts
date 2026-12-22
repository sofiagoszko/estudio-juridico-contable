import { MAX_IMAGEN_BYTES } from '@shared/media';
import { IMAGE_QUALITY_STEPS } from '@/config';
import type { Rect, Size } from '@/utils/image-crop';

export type ImageProblem = 'not-image' | 'unsupported' | 'too-large';

export class ImageError extends Error {
  readonly problem: ImageProblem;

  constructor(problem: ImageProblem) {
    super(problem);
    this.name = 'ImageError';
    this.problem = problem;
  }
}

export type ImageFormat = 'image/webp' | 'image/jpeg';

export type DrawingContext = Pick<
  CanvasRenderingContext2D,
  'drawImage' | 'imageSmoothingEnabled' | 'imageSmoothingQuality'
>;

export interface CanvasLike {
  width: number;
  height: number;
  getContext: (type: '2d') => DrawingContext | null;
  toBlob: (callback: BlobCallback, type?: string, quality?: number) => void;
}

export async function decodeImage(
  file: Blob,
  decode: (file: Blob) => Promise<ImageBitmap> = (blob) =>
    createImageBitmap(blob, { imageOrientation: 'from-image' }),
): Promise<ImageBitmap> {
  try {
    return await decode(file);
  } catch {
    throw new ImageError('not-image');
  }
}

export function drawCrop(
  context: DrawingContext,
  source: CanvasImageSource,
  crop: Rect,
  output: Size,
) {
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = 'high';
  context.drawImage(
    source,
    crop.x,
    crop.y,
    crop.width,
    crop.height,
    0,
    0,
    output.width,
    output.height,
  );
}

interface RenderDeps {
  createCanvas?: (size: Size) => CanvasLike;
  maxBytes?: number;
  qualities?: readonly number[];
}

export async function renderImage(
  source: CanvasImageSource,
  crop: Rect,
  target: Size,
  format: ImageFormat,
  {
    createCanvas = browserCanvas,
    maxBytes = MAX_IMAGEN_BYTES,
    qualities = IMAGE_QUALITY_STEPS,
  }: RenderDeps = {},
): Promise<Blob> {
  const canvas = createCanvas(target);
  const context = canvas.getContext('2d');
  if (!context) throw new ImageError('unsupported');
  drawCrop(context, source, crop, target);

  let current = format;
  for (const quality of qualities) {
    const blob = await encode(canvas, current, quality);
    if (blob.size <= maxBytes) return blob;
    current = blob.type === 'image/jpeg' ? 'image/jpeg' : current;
  }
  throw new ImageError('too-large');
}

// Safari no genera WebP desde un canvas: devuelve PNG. En ese caso se usa JPG, que el Worker también acepta.
async function encode(canvas: CanvasLike, format: ImageFormat, quality: number): Promise<Blob> {
  const blob = await toBlob(canvas, format, quality);
  if (blob?.type === format) return blob;
  if (format === 'image/webp') return encode(canvas, 'image/jpeg', quality);
  throw new ImageError('unsupported');
}

const toBlob = (canvas: CanvasLike, type: string, quality: number) =>
  new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, type, quality);
  });

function browserCanvas({ width, height }: Size): CanvasLike {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}
