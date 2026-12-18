import { describe, expect, test } from 'vitest';
import ejemplo from './content/ejemplo.json';
import { contentSchema, type Servicio } from './content/schema';
import {
  buildWhatsappUrl,
  mensajePorDefecto,
  profesionalDeArea,
  whatsappDeProfesional,
  whatsappDeServicio,
} from './whatsapp';

const { profesionales } = contentSchema.parse(ejemplo);
const laura = profesionalDeArea(profesionales, 'juridica');

const FAMILIA: Servicio = {
  id: 'familia-y-sucesiones',
  titulo: 'Familia y sucesiones',
  resumenMenu: 'Divorcios, alimentos, sucesiones',
  descripcion: 'Divorcios, alimentos y sucesiones.',
};

const FACTURACION: Servicio = {
  id: 'facturacion-electronica',
  titulo: 'Facturación electrónica',
  resumenMenu: 'Punto de venta y facturas en ARCA',
  descripcion: 'Habilitamos tu punto de venta en ARCA.',
};

// Enlaces copiados de la maqueta (spa/index.html).
const ENLACE_FAMILIA =
  'https://wa.me/5492215550101?text=Hola%20Laura%2C%20quiero%20hacer%20una%20consulta%20sobre%20familia%20y%20sucesiones.';
const ENLACE_FACTURACION =
  'https://wa.me/5492215550102?text=Hola%20Carolina%2C%20quiero%20hacer%20una%20consulta%20sobre%20facturaci%C3%B3n%20electr%C3%B3nica.';
const ENLACE_LAURA =
  'https://wa.me/5492215550101?text=Hola%20Laura%2C%20quiero%20hacer%20una%20consulta.';

describe('buildWhatsappUrl', () => {
  test.each([
    ['tildes y espacios', 'Sucesión rápida', 'Sucesi%C3%B3n%20r%C3%A1pida'],
    ['ñ', 'Año', 'A%C3%B1o'],
    ['signos', '¿Hola? ¡Sí!', '%C2%BFHola%3F%20%C2%A1S%C3%AD!'],
    ['&, # y =', 'A&B #1 x=2', 'A%26B%20%231%20x%3D2'],
    ['saltos de línea', 'Hola\nChau', 'Hola%0AChau'],
  ])('codifica %s sin perder nada', (_caso, mensaje, codificado) => {
    const url = buildWhatsappUrl('5492215550101', mensaje);

    expect(url).toBe(`https://wa.me/5492215550101?text=${codificado}`);
    expect(new URL(url).searchParams.get('text')).toBe(mensaje);
  });
});

describe('mensajePorDefecto', () => {
  test('con un servicio, coincide con el de la maqueta', () => {
    expect(mensajePorDefecto(laura, FAMILIA)).toBe(
      'Hola Laura, quiero hacer una consulta sobre familia y sucesiones.',
    );
  });

  test('sin servicio, es una consulta general', () => {
    expect(mensajePorDefecto(laura)).toBe('Hola Laura, quiero hacer una consulta.');
  });

  test.each([
    ['Dra. Laura Fernández', 'Laura'],
    ['Dra Laura Fernández', 'Laura'],
    ['Dra.Laura Fernández', 'Laura'],
    ['Lic. Cdora. Carolina Díaz', 'Carolina'],
    ['Carolina Díaz', 'Carolina'],
    ['Licia Gómez', 'Licia'],
    ['Ángela', 'Ángela'],
    ['Dra.', 'Dra.'],
  ])('a "%s" la saluda como "%s"', (nombre, saludo) => {
    expect(mensajePorDefecto({ nombre })).toBe(`Hola ${saludo}, quiero hacer una consulta.`);
  });
});

describe('profesionalDeArea', () => {
  test('lanza un error claro si el área no tiene profesional', () => {
    expect(() => profesionalDeArea([laura], 'contable')).toThrow(
      'No hay una profesional cargada para el área "contable".',
    );
  });
});

test('whatsappDeProfesional arma el enlace de la maqueta', () => {
  expect(whatsappDeProfesional(laura)).toBe(ENLACE_LAURA);
});

describe('whatsappDeServicio', () => {
  test('usa el número y el nombre de la profesional del área', () => {
    expect(whatsappDeServicio(profesionales, 'juridica', FAMILIA)).toBe(ENLACE_FAMILIA);
    expect(whatsappDeServicio(profesionales, 'contable', FACTURACION)).toBe(ENLACE_FACTURACION);
  });

  test('un mensaje propio reemplaza al por defecto', () => {
    const servicio = { ...FAMILIA, mensajeWhatsapp: 'Hola, ¿qué papeles llevo?' };

    expect(whatsappDeServicio(profesionales, 'juridica', servicio)).toBe(
      'https://wa.me/5492215550101?text=Hola%2C%20%C2%BFqu%C3%A9%20papeles%20llevo%3F',
    );
  });

  test.each([
    ['vacío', ''],
    ['con solo espacios', ' \n '],
  ])('con un mensaje propio %s usa el por defecto', (_caso, mensajeWhatsapp) => {
    expect(whatsappDeServicio(profesionales, 'juridica', { ...FAMILIA, mensajeWhatsapp })).toBe(
      ENLACE_FAMILIA,
    );
  });

  test('no arma un enlace si el área no tiene profesional', () => {
    expect(() => whatsappDeServicio([laura], 'contable', FACTURACION)).toThrow(
      'No hay una profesional cargada para el área "contable".',
    );
  });
});
