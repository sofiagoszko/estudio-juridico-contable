import { MEDIDAS_IMAGEN } from '@shared/media';
import { describe, expect, test } from 'vitest';
import {
  baseCrop,
  CENTER,
  canMove,
  cropRect,
  isLargeEnough,
  minimumSize,
  movedBy,
} from '@/utils/image-crop';

const PORTADA = { width: MEDIDAS_IMAGEN.portada.ancho, height: MEDIDAS_IMAGEN.portada.alto };
const PROFESIONAL = {
  width: MEDIDAS_IMAGEN.profesional.ancho,
  height: MEDIDAS_IMAGEN.profesional.alto,
};
const PORTADA_ASPECT = PORTADA.width / PORTADA.height;
const FOTO = { width: 4000, height: 3000 };
const SCALE = 2 / 3;

describe('baseCrop', () => {
  test('en una foto más alta que la proporción, usa todo el ancho', () => {
    expect(baseCrop(FOTO, PORTADA_ASPECT)).toEqual({ width: 4000, height: 4000 / PORTADA_ASPECT });
  });

  test('en una foto más ancha que la proporción, usa todo el alto', () => {
    expect(baseCrop(FOTO, 4 / 5)).toEqual({ width: 2400, height: 3000 });
  });
});

describe('cropRect', () => {
  test('centrado, recorta el centro con la proporción pedida', () => {
    const crop = cropRect(FOTO, 4 / 5, CENTER);

    expect(crop).toEqual({ x: 800, y: 0, width: 2400, height: 3000 });
    expect(crop.width / crop.height).toBeCloseTo(4 / 5);
  });

  test('las posiciones extremas llegan a los bordes y no se salen', () => {
    expect(cropRect(FOTO, 4 / 5, { x: 0, y: 0 })).toMatchObject({ x: 0, y: 0 });
    expect(cropRect(FOTO, 4 / 5, { x: 1, y: 1 })).toMatchObject({ x: 1600, y: 0 });
    expect(cropRect(FOTO, 4 / 5, { x: 3, y: -1 })).toMatchObject({ x: 1600, y: 0 });
  });
});

describe('minimumSize e isLargeEnough', () => {
  test('la portada se acepta desde 1280 × 533', () => {
    expect(minimumSize(PORTADA, SCALE)).toEqual({ width: 1280, height: 533 });
  });

  test('una foto grande alcanza', () => {
    expect(isLargeEnough(FOTO, PORTADA, SCALE)).toBe(true);
  });

  test('una foto justo del mínimo alcanza, aunque sea más chica que la medida final', () => {
    expect(isLargeEnough({ width: 1280, height: 533 }, PORTADA, SCALE)).toBe(true);
    expect(isLargeEnough({ width: 1280, height: 960 }, PORTADA, SCALE)).toBe(true);
  });

  test('una foto por debajo del mínimo no alcanza', () => {
    expect(isLargeEnough({ width: 1279, height: 960 }, PORTADA, SCALE)).toBe(false);
    expect(isLargeEnough({ width: 1600, height: 500 }, PORTADA, SCALE)).toBe(false);
    expect(isLargeEnough({ width: 3000, height: 600 }, PROFESIONAL, SCALE)).toBe(false);
  });
});

describe('canMove', () => {
  test('una foto con la misma proporción del recorte no se puede mover', () => {
    expect(canMove(PORTADA, cropRect(PORTADA, PORTADA_ASPECT, CENTER))).toBe(false);
  });

  test('una foto con otra proporción se puede mover', () => {
    expect(canMove(FOTO, cropRect(FOTO, PORTADA_ASPECT, CENTER))).toBe(true);
  });
});

describe('movedBy', () => {
  test('arrastrar a la derecha muestra más de la izquierda de la foto', () => {
    const crop = cropRect(FOTO, 4 / 5, CENTER);

    expect(movedBy(FOTO, crop, CENTER, 160, 0)).toEqual({ x: 0.4, y: 0.5 });
  });

  test('no se sale de los bordes', () => {
    const crop = cropRect(FOTO, 4 / 5, CENTER);

    expect(movedBy(FOTO, crop, CENTER, -10_000, 0)).toEqual({ x: 1, y: 0.5 });
  });

  test('si no hay margen en un sentido, no se mueve en ese sentido', () => {
    const crop = cropRect(FOTO, 4 / 5, CENTER);

    expect(movedBy(FOTO, crop, CENTER, 100, 100)).toEqual({ x: 0.5 - 100 / 1600, y: 0.5 });
  });
});
