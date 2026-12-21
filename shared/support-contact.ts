import * as z from 'zod';

export const supportContactSchema = z.object({
  whatsapp: z.string().regex(/^549\d{10}$/),
  email: z.email(),
});

export type SupportContact = z.infer<typeof supportContactSchema>;
