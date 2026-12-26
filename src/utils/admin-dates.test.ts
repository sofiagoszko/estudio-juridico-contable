import { expect, test } from 'vitest';
import { lastModifiedText } from '@/utils/admin-dates';

// 21/12/2026 a las 10:00 en Argentina (UTC-3).
const now = new Date('2026-12-21T13:00:00Z');

test.each([
  ['2026-12-21T12:30:00Z', 'Modificado hoy por Carolina'],
  ['2026-12-21T03:30:00Z', 'Modificado hoy por Carolina'],
  ['2026-12-21T02:30:00Z', 'Modificado ayer por Carolina'],
  ['2026-12-03T15:00:00Z', 'Modificado el 3 de diciembre por Carolina'],
  ['2025-11-30T15:00:00Z', 'Modificado el 30 de noviembre de 2025 por Carolina'],
])('guardado el %s: "%s", con el día de Argentina', (updatedAt, text) => {
  expect(lastModifiedText(updatedAt, 'Carolina', now)).toBe(text);
});

test('una sección que nunca se guardó', () => {
  expect(lastModifiedText(null, null, now)).toBe('Sin cambios todavía');
});
