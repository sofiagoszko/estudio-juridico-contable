export interface ImageHeader {
  type: 'webp' | 'jpg';
  width: number;
  height: number;
}

export function readImageHeader(bytes: Uint8Array): ImageHeader | null {
  if (isWebp(bytes)) return readWebp(bytes);
  if (isJpeg(bytes)) return readJpeg(bytes);
  return null;
}

const ascii = (bytes: Uint8Array, start: number, length: number) =>
  String.fromCharCode(...bytes.subarray(start, start + length));

const isWebp = (bytes: Uint8Array) =>
  bytes.length >= 16 && ascii(bytes, 0, 4) === 'RIFF' && ascii(bytes, 8, 4) === 'WEBP';

const WEBP_HEADER_BYTES: Record<string, number> = { 'VP8 ': 30, VP8L: 25, VP8X: 30 };

const isJpeg = (bytes: Uint8Array) =>
  bytes.length >= 4 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;

function readWebp(bytes: Uint8Array): ImageHeader | null {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const chunk = ascii(bytes, 12, 4);
  if (bytes.length < (WEBP_HEADER_BYTES[chunk] ?? Infinity)) return null;

  switch (chunk) {
    case 'VP8 ': {
      const hasStartCode = bytes[23] === 0x9d && bytes[24] === 0x01 && bytes[25] === 0x2a;
      if (!hasStartCode) return null;
      return webp(view.getUint16(26, true) & 0x3fff, view.getUint16(28, true) & 0x3fff);
    }
    case 'VP8L': {
      if (bytes[20] !== 0x2f) return null;
      const bits = view.getUint32(21, true);
      return webp((bits & 0x3fff) + 1, ((bits >>> 14) & 0x3fff) + 1);
    }
    case 'VP8X':
      return webp(uint24(bytes, 24) + 1, uint24(bytes, 27) + 1);
    default:
      return null;
  }
}

const webp = (width: number, height: number): ImageHeader => ({ type: 'webp', width, height });

const uint24 = (bytes: Uint8Array, start: number) =>
  (bytes[start] ?? 0) | ((bytes[start + 1] ?? 0) << 8) | ((bytes[start + 2] ?? 0) << 16);

// Inicio de cuadro (SOF): de C0 a CF, salvo C4 (tablas Huffman), C8 (reservado) y CC (tablas aritméticas).
const isStartOfFrame = (marker: number) =>
  marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc;

const START_OF_SCAN = 0xda;

function readJpeg(bytes: Uint8Array): ImageHeader | null {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let offset = 2;

  while (offset + 4 <= bytes.length) {
    if (bytes[offset] !== 0xff) return null;
    const marker = bytes[offset + 1] ?? 0;
    if (marker === 0xff) {
      offset += 1;
      continue;
    }
    if (marker === START_OF_SCAN) return null;

    const length = view.getUint16(offset + 2);
    if (length < 2) return null;
    if (isStartOfFrame(marker)) {
      if (offset + 9 > bytes.length) return null;
      return { type: 'jpg', height: view.getUint16(offset + 5), width: view.getUint16(offset + 7) };
    }
    offset += 2 + length;
  }
  return null;
}
