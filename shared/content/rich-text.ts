import * as z from 'zod';

export const FORMATO_NO_ADMITIDO =
  'El texto tiene un formato que el sitio no admite. Usá solo títulos, párrafos, listas, negrita, cursiva y enlaces.';
export const ENLACE_PERMITIDO = /^(?:https:\/\/[^\s/]+|mailto:[^\s@]+@[^\s@]+)\S*$/i;
export const NIVELES_DE_TITULO = [2, 3] as const;

const marcaSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('bold') }),
  z.object({ type: z.literal('italic') }),
  z.object({
    type: z.literal('link'),
    attrs: z.object({
      href: z
        .string()
        .regex(
          ENLACE_PERMITIDO,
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
    attrs: z.object({ level: z.literal(NIVELES_DE_TITULO) }),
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

    const resultado = documentoSchema.safeParse(valor, { error: () => FORMATO_NO_ADMITIDO });
    if (!resultado.success) {
      return rechazar(resultado.error.issues[0]?.message ?? FORMATO_NO_ADMITIDO);
    }

    const texto = textoPlano(resultado.data).trim();
    if (!texto) return rechazar(`Completá ${campoConArticulo}.`);
    if ([...texto].length > max) {
      return rechazar(`Acortá ${campoConArticulo}: admite hasta ${max} caracteres.`);
    }
    return resultado.data;
  });

// Quita lo que el editor agrega y el sitio no usa (como el target de los enlaces), para que
// el mismo texto dé siempre el mismo documento. Devuelve null si algo no está admitido.
export function normalizarTexto(valor: unknown): TextoConFormato | null {
  const resultado = documentoSchema.safeParse(valor);
  return resultado.success ? resultado.data : null;
}

// Cuenta igual que la validación de arriba, para que el contador del panel coincida con ella.
export function largoDeTexto(documento: TextoConFormato): number {
  return [...textoPlano(documento).trim()].length;
}

interface Nodo {
  type: string;
  text?: string;
  content?: Nodo[];
}

function textoPlano({ text = '', content = [] }: Nodo): string {
  return text + content.map(textoPlano).join('');
}
