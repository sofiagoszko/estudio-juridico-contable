import { describe, expect, test } from 'vitest';
import { jpeg, pdf, webpExtended, webpLossless, webpLossy } from '../test/images';
import { readImageHeader } from './image-header';

describe('readImageHeader', () => {
  test.each([
    ['WebP con pérdida (VP8)', webpLossy(1920, 1120)],
    ['WebP sin pérdida (VP8L)', webpLossless(1920, 1120)],
    ['WebP extendido (VP8X)', webpExtended(1920, 1120)],
  ])('lee el tipo y las medidas de un %s', (_, bytes) => {
    expect(readImageHeader(bytes)).toEqual({ type: 'webp', width: 1920, height: 1120 });
  });

  test('lee las medidas de un JPEG aunque haya segmentos antes del cuadro', () => {
    expect(readImageHeader(jpeg(1200, 630))).toEqual({ type: 'jpg', width: 1200, height: 630 });
  });

  test.each([
    ['un PDF', pdf()],
    ['texto', new TextEncoder().encode('<html><body>hola</body></html>')],
    ['un archivo vacío', new Uint8Array()],
    ['un WebP cortado', webpLossy(1920, 1120).slice(0, 26)],
    ['un JPEG cortado', jpeg(1200, 630).slice(0, 24)],
    ['un PNG', new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13])],
  ])('devuelve null para %s', (_, bytes) => {
    expect(readImageHeader(bytes)).toBeNull();
  });

  test('un WebP con un bloque desconocido no es válido', () => {
    const bytes = webpExtended(800, 1000);
    bytes.set(new TextEncoder().encode('ALPH'), 12);

    expect(readImageHeader(bytes)).toBeNull();
  });
});
