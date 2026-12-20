import * as z from 'zod';

const FORMATO =
  'El texto tiene un formato que el sitio no admite. Usá solo títulos, párrafos, listas, negrita, cursiva y enlaces.';
const ENLACE = /^(?:https:\/\/[^\s/]+|mailto:[^\s@]+@[^\s@]+)\S*$/i;

const marcaSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('bold') }),
  z.object({ type: z.literal('italic') }),
  z.object({
    type: z.literal('link'),
    attrs: z.object({
      href: z
        .string()
        .regex(
          ENLACE,
          'Hay un enlace que no es válido. Tiene que empezar con https:// o ser un mail.',
        ),
    }),
  }),
]);

const enLineaSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('text'),
    text: z.string().min(1),
    marks: z.array(marcaSchema).optional(),
  }),
  z.object({ type: z.literal('hardBreak') }),
]);

const parrafoSchema = z.object({
  type: z.literal('paragraph'),
  content: z.array(enLineaSchema).optional(),
});

const itemSchema = z.object({
  type: z.literal('listItem'),
  content: z.array(parrafoSchema).min(1),
});

const bloqueSchema = z.discriminatedUnion('type', [
  parrafoSchema,
  z.object({
    type: z.literal('heading'),
    attrs: z.object({ level: z.literal([2, 3]) }),
    content: z.array(enLineaSchema).optional(),
  }),
  z.object({ type: z.literal('bulletList'), content: z.array(itemSchema).min(1) }),
  z.object({
    type: z.literal('orderedList'),
    attrs: z.object({ start: z.int().min(1) }).optional(),
    content: z.array(itemSchema).min(1),
  }),
]);

// Es el JSON que produce Tiptap, limitado a lo que el sitio sabe mostrar.
const documentoSchema = z.object({
  type: z.literal('doc'),
  content: z.array(bloqueSchema),
});

export type TextoConFormato = z.infer<typeof documentoSchema>;
export type Bloque = TextoConFormato['content'][number];
export type EnLinea = z.infer<typeof enLineaSchema>;
export type Marca = z.infer<typeof marcaSchema>;

// El panel muestra un solo campo, así que hay un solo error y no uno por cada parte del documento.
export const textoConFormato = (campoConArticulo: string, max: number) =>
  z.unknown().transform((valor, ctx): TextoConFormato => {
    const rechazar = (message: string) => {
      ctx.addIssue({ code: 'custom', message });
      return z.NEVER;
    };

    if (valor === undefined) return rechazar(`Completá ${campoConArticulo}.`);

    const resultado = documentoSchema.safeParse(valor, { error: () => FORMATO });
    if (!resultado.success) return rechazar(resultado.error.issues[0]?.message ?? FORMATO);

    const texto = textoPlano(resultado.data).trim();
    if (!texto) return rechazar(`Completá ${campoConArticulo}.`);
    if ([...texto].length > max) {
      return rechazar(`Acortá ${campoConArticulo}: admite hasta ${max} caracteres.`);
    }
    return resultado.data;
  });

interface Nodo {
  type: string;
  text?: string;
  content?: Nodo[];
}

function textoPlano({ text = '', content = [] }: Nodo): string {
  return text + content.map(textoPlano).join('');
}
