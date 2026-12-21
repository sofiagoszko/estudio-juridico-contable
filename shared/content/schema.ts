import * as z from 'zod';
import { textoConFormato } from './rich-text';

const AREAS = ['juridica', 'contable'] as const;

const SECCION = { error: 'Falta completar esta sección.' };

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const CLAVE_IMAGEN = /^[a-z0-9]+(?:[-/][a-z0-9]+)*\.(?:webp|jpg|png)$/;
const TELEFONO = /^\+?[\d\s()-]{6,30}$/;
const WHATSAPP = /^549\d{10}$/;

const texto = (campoConArticulo: string, max: number) =>
  z
    .string({ error: `Completá ${campoConArticulo}.` })
    .trim()
    .min(1, `Completá ${campoConArticulo}.`)
    .max(max, `Acortá ${campoConArticulo}: admite hasta ${max} caracteres.`);

const id = z
  .string({ error: 'Falta el identificador.' })
  .max(60, 'Acortá el identificador: admite hasta 60 caracteres.')
  .regex(SLUG, {
    message: 'El identificador solo puede tener minúsculas sin tilde, números y guiones.',
    abort: true,
  });

const imagen = z
  .string({ error: 'Subí una imagen JPG o PNG.' })
  .max(200, 'La imagen no es válida. Volvé a subirla.')
  .regex(CLAVE_IMAGEN, 'La imagen no es válida. Volvé a subirla.');

const servicioDe = (area: Area) =>
  z.object(
    {
      id: id.refine(
        (valor) => valor.startsWith(`${area}-`),
        `El identificador tiene que empezar con "${area}-".`,
      ),
      titulo: texto('el título del servicio', 80),
      resumenMenu: texto('el resumen para el menú', 45),
      descripcion: texto('la descripción del servicio', 160),
      mensajeWhatsapp: z
        .string({ error: 'El mensaje de WhatsApp tiene que ser un texto.' })
        .trim()
        .max(300, 'Acortá el mensaje de WhatsApp: admite hasta 300 caracteres.')
        .optional(),
    },
    SECCION,
  );

const areaDe = (area: Area) =>
  z.object(
    {
      titulo: texto('el título del área', 80),
      descripcion: texto('la descripción del área', 300),
      servicios: z
        .array(servicioDe(area), SECCION)
        .min(1, 'Cargá al menos un servicio en esta área.')
        .max(20, 'Quitá algún servicio: cada área admite hasta 20.')
        .superRefine((servicios, ctx) => {
          servicios.forEach(({ id, titulo }, indice) => {
            const anteriores = servicios.slice(0, indice);

            if (anteriores.some((otro) => otro.id === id)) {
              ctx.addIssue({
                code: 'custom',
                path: [indice, 'id'],
                message: `Ya hay otro servicio con el identificador "${id}".`,
              });
            }
            if (anteriores.some((otro) => mismoNombre(otro.titulo, titulo))) {
              ctx.addIssue({
                code: 'custom',
                path: [indice, 'titulo'],
                message: `Ya hay otro servicio llamado "${titulo}" en esta área. Cambiá el título.`,
              });
            }
          });
        }),
    },
    SECCION,
  );

const profesionalSchema = z.object(
  {
    id,
    nombre: texto('el nombre', 80),
    titulo: texto('el título profesional', 80),
    matriculaOTrayectoria: texto('la matrícula o trayectoria', 120),
    descripcion: texto('la descripción de la profesional', 400),
    foto: imagen,
    telefono: z
      .string({ error: 'Completá el teléfono.' })
      .trim()
      .regex(
        TELEFONO,
        'El teléfono no parece válido. Usá solo números, espacios y guiones, por ejemplo +54 9 221 555-0101.',
      ),
    whatsapp: z
      .string({ error: 'Completá el WhatsApp.' })
      .trim()
      .regex(
        WHATSAPP,
        'El WhatsApp no es válido. Escribí 549, la característica sin el 0 y el número sin el 15, todo junto. Por ejemplo, 5492215550101.',
      ),
    email: texto('el email', 254).pipe(
      z.email(
        'El email no parece válido. Revisá que tenga @ y un dominio, por ejemplo nombre@correo.com.',
      ),
    ),
    area: z.enum(AREAS, { error: 'El área tiene que ser jurídica o contable.' }),
  },
  SECCION,
);

export const contentSchema = z
  .object(
    {
      portada: z.object(
        {
          rotulo: texto('el rótulo de la portada', 60),
          titulo: texto('el título de la portada', 80),
          bajada: texto('la bajada de la portada', 300),
          imagen,
          imagenMovil: imagen,
        },
        SECCION,
      ),
      areas: z.object(
        {
          juridica: areaDe('juridica'),
          contable: areaDe('contable').extend({
            notaAbono: texto('la nota sobre el abono', 300),
          }),
        },
        SECCION,
      ),
      nosotras: z.object(
        {
          rotulo: texto('el rótulo de la sección', 60),
          titulo: texto('el título de la sección', 80),
          texto: texto('el texto de la sección', 1000),
        },
        SECCION,
      ),
      profesionales: z
        .array(profesionalSchema, SECCION)
        .length(2, 'Tiene que haber exactamente dos profesionales.')
        .refine(
          (profesionales) => sinRepetidos(profesionales.map(({ area }) => area)),
          'Tiene que haber una profesional por área: una jurídica y una contable.',
        )
        .refine(
          (profesionales) => sinRepetidos(profesionales.map(({ id }) => id)),
          'Las dos profesionales tienen el mismo identificador.',
        ),
      contacto: z.object(
        {
          texto: texto('el texto de contacto', 300),
          horario: texto('el horario de atención', 120),
        },
        SECCION,
      ),
      pie: z.object({ descripcion: texto('la descripción del pie', 300) }, SECCION),
      seo: z.object(
        {
          titulo: texto('el título para buscadores', 60),
          descripcion: texto('la descripción para buscadores', 160),
          imagen,
        },
        SECCION,
      ),
      privacidad: z.object(
        { texto: textoConFormato('la política de privacidad', 30_000) },
        SECCION,
      ),
    },
    { error: 'El contenido del sitio no es válido.' },
  );

function sinRepetidos(valores: string[]): boolean {
  return new Set(valores).size === valores.length;
}

function mismoNombre(a: string, b: string): boolean {
  return a.localeCompare(b, 'es', { sensitivity: 'base' }) === 0;
}

export type Content = z.infer<typeof contentSchema>;
export type Area = (typeof AREAS)[number];
export type Servicio = z.infer<ReturnType<typeof servicioDe>>;
export type Profesional = z.infer<typeof profesionalSchema>;
