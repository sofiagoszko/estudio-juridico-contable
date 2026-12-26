import { describe, expect, test } from 'vitest';
import { hasPath } from '@/utils/has-path';

const value = {
  titulo: 'Jurídica',
  servicios: [{ titulo: 'Laboral', mensajeWhatsapp: undefined }],
};

describe('hasPath', () => {
  test.each([
    'titulo',
    'servicios',
    'servicios.0',
    'servicios.0.titulo',
    'servicios.0.mensajeWhatsapp',
  ])('encuentra "%s"', (path) => {
    expect(hasPath(value, path)).toBe(true);
  });

  test.each(['', 'hash', 'servicios.1', 'servicios.0.id', 'titulo.length', 'toString'])(
    'no encuentra "%s"',
    (path) => {
      expect(hasPath(value, path)).toBe(false);
    },
  );
});
