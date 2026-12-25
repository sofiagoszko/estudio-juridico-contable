import { expect, test } from 'vitest';
import { acceptanceText } from './acceptance';

const acceptedAt = new Date('2027-02-16T02:05:00.000Z');

test('dice cuándo aceptó y qué versión de cada texto, en hora de Argentina', () => {
  const versions = {
    privacidad: '2027-01-10T12:15:00.000Z',
    avisoLegal: '2027-01-11T03:30:00.000Z',
  };

  expect(acceptanceText({ acceptedAt, versions })).toBe(
    'El 15/02/2027 a las 23:05 (hora de Argentina) aceptó el uso de sus datos según la política de privacidad (versión del 10/01/2027 a las 09:15) y el aviso legal (versión del 11/01/2027 a las 00:30).',
  );
});

test('un texto que nunca se guardó figura como provisorio', () => {
  const versions = { privacidad: '2027-01-10T12:15:00.000Z', avisoLegal: null };

  expect(acceptanceText({ acceptedAt, versions })).toContain(
    'el aviso legal (texto provisorio, todavía sin publicar desde el panel).',
  );
});

test('sin las versiones, deja la constancia y dice que faltan', () => {
  expect(acceptanceText({ acceptedAt, versions: null })).toBe(
    'El 15/02/2027 a las 23:05 (hora de Argentina) aceptó el uso de sus datos según la política de privacidad y el aviso legal. No se pudo consultar qué versión de los textos estaba publicada.',
  );
});
