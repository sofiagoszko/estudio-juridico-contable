import * as z from 'zod';

export const CONTACT_API_PATH = '/api/contact';

export const CONTACT_LIMITS = {
  nombre: 100,
  email: 254,
  telefono: 30,
  mensajeMin: 10,
  mensaje: 2000,
  turnstileToken: 2048,
};

export const CONTACT_MESSAGES = {
  nombre: 'Escribí tu nombre y apellido para saber cómo dirigirnos a vos.',
  nombreLargo: `Acortá tu nombre: admite hasta ${CONTACT_LIMITS.nombre} caracteres.`,
  email:
    'El email no parece válido. Revisá que tenga @ y un dominio, por ejemplo nombre@correo.com.',
  telefono: 'Escribí solo números, con el código de área. Por ejemplo: 221 555 0101.',
  area: 'Elegí si tu consulta es jurídica o contable, así le llega a la profesional indicada.',
  mensajeCorto: `Contanos brevemente tu consulta (al menos ${CONTACT_LIMITS.mensajeMin} caracteres).`,
  mensajeLargo: `El mensaje es demasiado largo: acortalo a ${CONTACT_LIMITS.mensaje} caracteres.`,
  consentimiento:
    'Para enviar la consulta necesitamos que aceptes el uso de tus datos. Podés leer la política de privacidad.',
  avisoLegal: 'Para enviar la consulta necesitamos que leas y aceptes el aviso legal.',
  turnstile: 'No pudimos verificar que no sos un robot. Esperá unos segundos y volvé a intentar.',
  demasiadosIntentos:
    'Recibimos muchos intentos seguidos. Esperá un minuto y volvé a intentar, o escribinos por WhatsApp.',
  envioSinConfirmar:
    'No pudimos confirmar si tu consulta llegó. Revisá tu conexión y probá de nuevo, o escribinos por WhatsApp.',
  envioFallido:
    'No pudimos enviar tu consulta. Probá de nuevo en unos minutos o escribinos por WhatsApp.',
};

// Lo que no es dígito se permite solo como separador; la cantidad de dígitos se cuenta aparte.
const TELEFONO = /^\+?[\d\s()-]+$/;
const DIGITOS_TELEFONO = { min: 8, max: 15 };

// El nombre va en un encabezado del mail: un salto de línea podría agregar encabezados.
const SIN_CARACTERES_DE_CONTROL = /^[^\p{Cc}]*$/u;

const cantidadDeDigitos = (valor: string) => valor.replace(/\D/g, '').length;

export const contactSchema = z.object({
  nombre: z
    .string({ error: CONTACT_MESSAGES.nombre })
    .trim()
    .min(1, CONTACT_MESSAGES.nombre)
    .max(CONTACT_LIMITS.nombre, CONTACT_MESSAGES.nombreLargo)
    .regex(SIN_CARACTERES_DE_CONTROL, CONTACT_MESSAGES.nombre),
  email: z
    .string({ error: CONTACT_MESSAGES.email })
    .trim()
    .max(CONTACT_LIMITS.email, CONTACT_MESSAGES.email)
    .pipe(z.email(CONTACT_MESSAGES.email)),
  telefono: z
    .string({ error: CONTACT_MESSAGES.telefono })
    .trim()
    .max(CONTACT_LIMITS.telefono, CONTACT_MESSAGES.telefono)
    .refine(
      (valor) =>
        valor === '' ||
        (TELEFONO.test(valor) &&
          cantidadDeDigitos(valor) >= DIGITOS_TELEFONO.min &&
          cantidadDeDigitos(valor) <= DIGITOS_TELEFONO.max),
      CONTACT_MESSAGES.telefono,
    )
    .optional(),
  // Entrada de texto y no el enum: así el formulario puede empezar sin un área elegida.
  area: z
    .string({ error: CONTACT_MESSAGES.area })
    .pipe(z.enum(['juridica', 'contable'], { error: CONTACT_MESSAGES.area })),
  mensaje: z
    .string({ error: CONTACT_MESSAGES.mensajeCorto })
    .trim()
    .min(CONTACT_LIMITS.mensajeMin, CONTACT_MESSAGES.mensajeCorto)
    .max(CONTACT_LIMITS.mensaje, CONTACT_MESSAGES.mensajeLargo),
  consentimiento: z
    .boolean({ error: CONTACT_MESSAGES.consentimiento })
    .refine((aceptado) => aceptado, CONTACT_MESSAGES.consentimiento),
  avisoLegal: z
    .boolean({ error: CONTACT_MESSAGES.avisoLegal })
    .refine((aceptado) => aceptado, CONTACT_MESSAGES.avisoLegal),
  turnstileToken: z
    .string({ error: CONTACT_MESSAGES.turnstile })
    .min(1, CONTACT_MESSAGES.turnstile)
    .max(CONTACT_LIMITS.turnstileToken, CONTACT_MESSAGES.turnstile),
});

export type ContactInput = z.input<typeof contactSchema>;
export type Contact = z.output<typeof contactSchema>;
