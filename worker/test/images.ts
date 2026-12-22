const ascii = (text: string) => [...text].map((char) => char.charCodeAt(0));
const uint16LE = (value: number) => [value & 0xff, (value >> 8) & 0xff];
const uint24LE = (value: number) => [value & 0xff, (value >> 8) & 0xff, (value >> 16) & 0xff];
const uint16BE = (value: number) => [(value >> 8) & 0xff, value & 0xff];

const riff = (chunk: string, data: number[]) =>
  new Uint8Array([
    ...ascii('RIFF'),
    0,
    0,
    0,
    0,
    ...ascii('WEBP'),
    ...ascii(chunk),
    ...uint24LE(data.length),
    0,
    ...data,
  ]);

export const webpLossy = (width: number, height: number) =>
  riff('VP8 ', [0, 0, 0, 0x9d, 0x01, 0x2a, ...uint16LE(width), ...uint16LE(height), 0, 0]);

export function webpLossless(width: number, height: number) {
  const bits = (width - 1) | ((height - 1) << 14);
  return riff('VP8L', [0x2f, bits & 0xff, (bits >> 8) & 0xff, (bits >> 16) & 0xff, bits >>> 24]);
}

export const webpExtended = (width: number, height: number) =>
  riff('VP8X', [0, 0, 0, 0, ...uint24LE(width - 1), ...uint24LE(height - 1)]);

export const jpeg = (width: number, height: number) =>
  new Uint8Array([
    0xff,
    0xd8,
    0xff,
    0xe0,
    ...uint16BE(16),
    ...ascii('JFIF'),
    0,
    1,
    1,
    0,
    0,
    1,
    0,
    1,
    0,
    0,
    0xff,
    0xc0,
    ...uint16BE(17),
    8,
    ...uint16BE(height),
    ...uint16BE(width),
    3,
    1,
    0x22,
    0,
    2,
    0x11,
    1,
    3,
    0x11,
    1,
  ]);

export const pdf = () => new Uint8Array(ascii('%PDF-1.7\n%âãÏÓ\n1 0 obj\n<< >>\nendobj\n'));
