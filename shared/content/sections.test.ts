import { describe, expect, test } from 'vitest';
import ejemplo from './ejemplo.json';
import { contentSchema } from './schema';
import { esSeccion, SECCIONES, seccionSchemas } from './sections';

const example = contentSchema.parse(ejemplo);

test.each<[string, unknown]>([
  ['portada', example.portada],
  ['servicios-juridicos', example.areas.juridica],
  ['servicios-contables', example.areas.contable],
  ['nosotras', example.nosotras],
  ['profesionales', example.profesionales],
  ['contacto-footer', { contacto: example.contacto, footer: example.footer }],
  ['seo', example.seo],
  ['privacidad', example.privacidad],
  ['aviso-legal', example.avisoLegal],
])('la parte "%s" del ejemplo valida con su esquema y no pierde campos', (seccion, datos) => {
  if (!esSeccion(seccion)) {
    throw new Error(`Sección inexistente: ${seccion}`);
  }
  expect(seccionSchemas[seccion].parse(datos)).toEqual(datos);
});

test('avisa en español si falta una sección', () => {
  expect(seccionSchemas.portada.safeParse(undefined).error?.issues).toMatchObject([
    { message: 'Falta completar esta sección.' },
  ]);
  expect(seccionSchemas['contacto-footer'].safeParse(undefined).error?.issues).toMatchObject([
    { message: 'Falta completar esta sección.' },
  ]);
});

test('cada área exige su prefijo en el id, sin mirar la otra', () => {
  const contable = {
    ...example.areas.contable,
    servicios: example.areas.contable.servicios.map((servicio, indice) =>
      indice === 0 ? { ...servicio, id: 'juridica-laboral' } : servicio,
    ),
  };

  expect(seccionSchemas['servicios-contables'].safeParse(contable).error?.issues).toEqual([
    expect.objectContaining({
      path: ['servicios', 0, 'id'],
      message: 'El identificador tiene que empezar con "contable-".',
    }),
  ]);
});

test('un área rechaza un id repetido dentro de ella', () => {
  const [primero, segundo, ...resto] = example.areas.juridica.servicios;
  if (!primero || !segundo) {
    throw new Error('El ejemplo necesita al menos dos servicios jurídicos.');
  }
  const juridica = {
    ...example.areas.juridica,
    servicios: [primero, { ...segundo, id: primero.id }, ...resto],
  };

  expect(seccionSchemas['servicios-juridicos'].safeParse(juridica).error?.issues).toEqual([
    expect.objectContaining({
      path: ['servicios', 1, 'id'],
      message: `Ya hay otro servicio con el identificador "${primero.id}".`,
    }),
  ]);
});

describe('esSeccion', () => {
  test.each([...SECCIONES])('acepta "%s"', (seccion) => {
    expect(esSeccion(seccion)).toBe(true);
  });

  test.each(['areas', 'contacto', 'Portada', '', 'toString'])('rechaza "%s"', (valor) => {
    expect(esSeccion(valor)).toBe(false);
  });
});
