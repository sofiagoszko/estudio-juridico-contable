import { expect, test } from 'vitest';
import { draftForService, EMPTY_DRAFT } from '@/features/contact/contact-draft';

const laboral = { titulo: 'Laboral' };
const monotributo = { titulo: 'Monotributo' };

const laborDraft = draftForService(EMPTY_DRAFT, 'juridica', laboral);

test('elige el área y empieza el mensaje con el servicio', () => {
  expect(laborDraft).toMatchObject({ area: 'juridica', message: 'Consulta sobre Laboral: ' });
});

test('si nadie tocó el mensaje precargado, otro servicio lo reemplaza', () => {
  expect(draftForService(laborDraft, 'contable', monotributo)).toMatchObject({
    area: 'contable',
    message: 'Consulta sobre Monotributo: ',
  });
});

test('conserva lo que la persona escribió y suma la consulta nueva', () => {
  const written = { ...laborDraft, message: 'Consulta sobre Laboral: me despidieron.' };

  expect(draftForService(written, 'contable', monotributo)).toMatchObject({
    area: 'contable',
    message: 'Consulta sobre Laboral: me despidieron.\n\nConsulta sobre Monotributo: ',
  });
});

test('volver al mismo servicio no repite la consulta ni borra lo escrito', () => {
  const written = { ...laborDraft, message: 'Consulta sobre Laboral: me despidieron.' };

  expect(draftForService(written, 'juridica', laboral).message).toBe(written.message);
});

test('elegir un tercer servicio reemplaza solo la consulta que quedó sin completar', () => {
  const written = { ...laborDraft, message: 'Consulta sobre Laboral: me despidieron.' };
  const second = draftForService(written, 'contable', monotributo);

  expect(draftForService(second, 'contable', { titulo: 'Ingresos Brutos' }).message).toBe(
    'Consulta sobre Laboral: me despidieron.\n\nConsulta sobre Ingresos Brutos: ',
  );
});
