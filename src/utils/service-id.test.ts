import { seccionSchemas } from '@shared/content/sections';
import { expect, test } from 'vitest';
import { serviceId } from '@/utils/service-id';

test.each([
  ['contable', 'Monotributo', 'contable-monotributo'],
  ['contable', 'Monotributo simplificado', 'contable-monotributo-simplificado'],
  ['juridica', 'Sucesiones y Herencias', 'juridica-sucesiones-y-herencias'],
  ['juridica', 'Daños, accidentes & seguros', 'juridica-danos-accidentes-seguros'],
  ['juridica', '  Familia  ', 'juridica-familia'],
  ['contable', 'IVA (régimen general)', 'contable-iva-regimen-general'],
  ['juridica', '', 'juridica-servicio'],
  ['juridica', '¿?', 'juridica-servicio'],
] as const)('%s + "%s" da %s', (area, titulo, id) => {
  expect(serviceId(area, titulo, [])).toBe(id);
});

test('si el id ya existe en el área, suma un sufijo', () => {
  expect(serviceId('juridica', 'Laboral', ['juridica-laboral'])).toBe('juridica-laboral-2');
  expect(serviceId('juridica', 'Laboral', ['juridica-laboral', 'juridica-laboral-2'])).toBe(
    'juridica-laboral-3',
  );
});

test('un título muy largo da un id de hasta 60 caracteres, también con sufijo', () => {
  const titulo = 'Asesoramiento integral en contratos comerciales y civiles de todo tipo';
  const id = serviceId('juridica', titulo, []);
  const withSuffix = serviceId('juridica', titulo, [id]);

  expect(id.length).toBeLessThanOrEqual(60);
  expect(withSuffix.length).toBeLessThanOrEqual(60);
  expect(withSuffix).toMatch(/-2$/);
});

test('el id generado siempre valida con el esquema del servicio', () => {
  const schema = seccionSchemas['servicios-juridicos'].shape.servicios.element.shape.id;
  const titulos = ['Laboral', '', 'Ñandú & cía.', 'a'.repeat(200), 'Sucesiones -- ya'];

  for (const titulo of titulos) {
    expect(schema.safeParse(serviceId('juridica', titulo, [])).success).toBe(true);
  }
});
