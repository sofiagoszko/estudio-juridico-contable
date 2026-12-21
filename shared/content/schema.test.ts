import { describe, expect, test } from 'vitest';
import ejemplo from './ejemplo.json';
import { contentSchema } from './schema';

type Ruta = (string | number)[];

const SERVICIO: Ruta = ['areas', 'juridica', 'servicios', 0];
const PROFESIONAL: Ruta = ['profesionales', 0];

function ejemploCon(ruta: Ruta, valor: unknown): unknown {
  const copia: unknown = structuredClone(ejemplo);
  const ultima = ruta.at(-1);
  const contenedor = ruta
    .slice(0, -1)
    .reduce<unknown>((nodo, clave) => Reflect.get(Object(nodo) as object, clave), copia);

  if (ultima === undefined || typeof contenedor !== 'object' || contenedor === null) {
    throw new Error(`Ruta inexistente en el ejemplo: ${ruta.join('.')}`);
  }
  Reflect.set(contenedor, ultima, valor);
  return copia;
}

function errores(contenido: unknown) {
  const resultado = contentSchema.safeParse(contenido);
  return resultado.success
    ? []
    : resultado.error.issues.map(({ path, message }) => ({ path, message }));
}

test('el JSON de ejemplo valida y no pierde ningún campo', () => {
  expect(contentSchema.parse(ejemplo)).toEqual(ejemplo);
});

describe('textos', () => {
  test.each<[string, Ruta, number, string]>([
    [
      'la descripción de un servicio',
      [...SERVICIO, 'descripcion'],
      160,
      'Acortá la descripción del servicio: admite hasta 160 caracteres.',
    ],
    [
      'el resumen del menú',
      [...SERVICIO, 'resumenMenu'],
      45,
      'Acortá el resumen para el menú: admite hasta 45 caracteres.',
    ],
    [
      'el título de SEO',
      ['seo', 'titulo'],
      60,
      'Acortá el título para buscadores: admite hasta 60 caracteres.',
    ],
    [
      'la descripción de SEO',
      ['seo', 'descripcion'],
      160,
      'Acortá la descripción para buscadores: admite hasta 160 caracteres.',
    ],
  ])('limita el largo de %s', (_nombre, path, max, message) => {
    expect(errores(ejemploCon(path, 'a'.repeat(max)))).toEqual([]);
    expect(errores(ejemploCon(path, 'a'.repeat(max + 1)))).toEqual([{ path, message }]);
  });

  test.each([
    ['vacío', ''],
    ['con solo espacios', '   '],
    ['ausente', undefined],
  ])('rechaza un campo obligatorio %s', (_caso, valor) => {
    const path = ['portada', 'titulo'];

    expect(errores(ejemploCon(path, valor))).toEqual([
      { path, message: 'Completá el título de la portada.' },
    ]);
  });

  test('recorta los espacios de los extremos', () => {
    const contenido = contentSchema.parse(ejemploCon(['portada', 'titulo'], '  Estudio  '));

    expect(contenido.portada.titulo).toBe('Estudio');
  });
});

describe('servicios', () => {
  test.each([
    ['ausente', undefined],
    ['vacío', ''],
    ['propio', 'Hola, ¿me pasás los requisitos?'],
  ])('acepta un mensaje de WhatsApp %s', (_caso, valor) => {
    expect(errores(ejemploCon([...SERVICIO, 'mensajeWhatsapp'], valor))).toEqual([]);
  });

  test('rechaza un id repetido en la misma área', () => {
    const path = ['areas', 'juridica', 'servicios', 1, 'id'];
    const id = 'juridica-familia-y-sucesiones';

    expect(errores(ejemploCon(path, id))).toEqual([
      { path, message: `Ya hay otro servicio con el identificador "${id}".` },
    ]);
  });

  test.each<[string, Ruta, string]>([
    ['jurídico', [...SERVICIO, 'id'], 'juridica-'],
    ['contable', ['areas', 'contable', 'servicios', 0, 'id'], 'contable-'],
  ])('exige que el id de un servicio %s empiece con su área', (_caso, path, prefijo) => {
    expect(errores(ejemploCon(path, 'laboral'))).toEqual([
      { path, message: `El identificador tiene que empezar con "${prefijo}".` },
    ]);
  });

  test('un id con el prefijo de la otra área no vale, así que nunca se repite entre áreas', () => {
    const path = ['areas', 'contable', 'servicios', 0, 'id'];

    expect(errores(ejemploCon(path, 'juridica-laboral'))).toEqual([
      { path, message: 'El identificador tiene que empezar con "contable-".' },
    ]);
  });

  test.each(['Laboral', 'laboral', 'LABORÁL'])(
    'rechaza un servicio llamado "%s" si ya hay otro "Laboral" en la misma área',
    (titulo) => {
      const path = ['areas', 'juridica', 'servicios', 0, 'titulo'];
      const repetido = ['areas', 'juridica', 'servicios', 1, 'titulo'];

      expect(errores(ejemploCon(path, titulo))).toEqual([
        {
          path: repetido,
          message: 'Ya hay otro servicio llamado "Laboral" en esta área. Cambiá el título.',
        },
      ]);
    },
  );

  test('acepta el mismo nombre en las dos áreas', () => {
    expect(errores(ejemploCon(['areas', 'contable', 'servicios', 0, 'titulo'], 'Laboral'))).toEqual(
      [],
    );
  });

  test.each(['Con Mayúsculas', 'con_guion_bajo', '-laboral', 'sucesión', ''])(
    'rechaza el id "%s" porque no sirve como ancla',
    (id) => {
      const path = [...SERVICIO, 'id'];

      expect(errores(ejemploCon(path, id))).toEqual([
        {
          path,
          message: 'El identificador solo puede tener minúsculas sin tilde, números y guiones.',
        },
      ]);
    },
  );

  test('rechaza un área sin servicios', () => {
    const path = ['areas', 'contable', 'servicios'];

    expect(errores(ejemploCon(path, []))).toEqual([
      { path, message: 'Cargá al menos un servicio en esta área.' },
    ]);
  });
});

describe('profesionales', () => {
  test.each([
    ['sin el 549', '2215550101'],
    ['sin el 9', '542215550101'],
    ['con espacios y guiones', '549 221 555-0101'],
    ['con un número de más', '54922155501011'],
    ['vacío', ''],
  ])('rechaza un WhatsApp %s', (_caso, whatsapp) => {
    const path = [...PROFESIONAL, 'whatsapp'];

    expect(errores(ejemploCon(path, whatsapp))).toEqual([
      {
        path,
        message:
          'El WhatsApp no es válido. Escribí 549, la característica sin el 0 y el número sin el 15, todo junto. Por ejemplo, 5492215550101.',
      },
    ]);
  });

  test('rechaza un email mal formado', () => {
    const path = [...PROFESIONAL, 'email'];

    expect(errores(ejemploCon(path, 'juridico@estudio'))).toEqual([
      {
        path,
        message:
          'El email no parece válido. Revisá que tenga @ y un dominio, por ejemplo nombre@correo.com.',
      },
    ]);
  });

  test('rechaza un teléfono con letras', () => {
    const path = [...PROFESIONAL, 'telefono'];

    expect(errores(ejemploCon(path, '221 555-0101 int. 2'))).toEqual([
      {
        path,
        message:
          'El teléfono no parece válido. Usá solo números, espacios y guiones, por ejemplo +54 9 221 555-0101.',
      },
    ]);
  });

  test('rechaza un área inexistente', () => {
    const path = [...PROFESIONAL, 'area'];

    expect(errores(ejemploCon(path, 'penal'))).toEqual([
      { path, message: 'El área tiene que ser jurídica o contable.' },
    ]);
  });

  test.each([1, 3])('rechaza %i profesionales', (cantidad) => {
    const [laura, carolina] = ejemplo.profesionales;
    const lista = [laura, carolina, { ...carolina, id: 'otra' }].slice(0, cantidad);

    expect(errores(ejemploCon(['profesionales'], lista))).toEqual([
      { path: ['profesionales'], message: 'Tiene que haber exactamente dos profesionales.' },
    ]);
  });

  test('rechaza dos profesionales en la misma área', () => {
    expect(errores(ejemploCon([...PROFESIONAL, 'area'], 'contable'))).toEqual([
      {
        path: ['profesionales'],
        message: 'Tiene que haber una profesional por área: una jurídica y una contable.',
      },
    ]);
  });

  test('rechaza dos profesionales con el mismo id', () => {
    expect(errores(ejemploCon([...PROFESIONAL, 'id'], 'carolina-diaz'))).toEqual([
      {
        path: ['profesionales'],
        message: 'Las dos profesionales tienen el mismo identificador.',
      },
    ]);
  });
});

describe('imágenes', () => {
  const path = ['portada', 'imagen'];

  test('exige también la foto de la portada para el celular', () => {
    const movil = ['portada', 'imagenMovil'];

    expect(errores(ejemploCon(movil, undefined))).toEqual([
      { path: movil, message: 'Subí una imagen JPG o PNG.' },
    ]);
  });

  test('acepta una clave con el uso y un uuid', () => {
    const clave = 'portada/3f2b8c1e-9d4a-4c57-8a36-0e5d7f9b1c22.webp';

    expect(errores(ejemploCon(path, clave))).toEqual([]);
  });

  test.each([
    '',
    '../secreto.webp',
    '/portada.webp',
    'portada//a.webp',
    'https://x.com/a.png',
    'logo.svg',
    'animacion.gif',
    'contrato.pdf',
  ])('rechaza la clave "%s"', (clave) => {
    expect(errores(ejemploCon(path, clave))).toEqual([
      { path, message: 'La imagen no es válida. Volvé a subirla.' },
    ]);
  });
});

test.each([
  ['ausente', undefined, 'Completá la política de privacidad.'],
  [
    'guardada como texto plano',
    'Tus datos se tratan según la ley.',
    'El texto tiene un formato que el sitio no admite. Usá solo títulos, párrafos, listas, negrita, cursiva y enlaces.',
  ],
])('rechaza una política de privacidad %s', (_caso, valor, message) => {
  const path = ['privacidad', 'texto'];

  expect(errores(ejemploCon(path, valor))).toEqual([{ path, message }]);
});

describe('estructura', () => {
  test.each(Object.keys(ejemplo))('avisa en español si falta la sección "%s"', (seccion) => {
    expect(errores(ejemploCon([seccion], undefined))).toEqual([
      { path: [seccion], message: 'Falta completar esta sección.' },
    ]);
  });

  test('descarta los campos que no conoce', () => {
    expect(contentSchema.parse({ ...ejemplo, campoViejo: 'x' })).toEqual(ejemplo);
  });
});
