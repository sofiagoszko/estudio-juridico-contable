import { esSeccion, type Seccion, seccionSchemas } from '@shared/content/sections';
import { defineMiddleware } from 'hono/handler';
import * as z from 'zod';
import type { AppEnv } from '../app-env';
import { notFound } from '../models/app-error';
import { parseOrThrow } from '../models/validation';
import { readJson } from './validate-json';

const HASH_ERROR = 'Falta indicar sobre qué versión se editó. Recargá la sección.';

const saveSectionSchema = (seccion: Seccion) =>
  z.object(
    {
      hash: z.string({ error: HASH_ERROR }).regex(/^[0-9a-f]{64}$/, HASH_ERROR),
      data: seccionSchemas[seccion],
    },
    { error: 'Los datos enviados no son válidos.' },
  );

export interface SaveSectionInput {
  seccion: Seccion;
  hash: string;
  data: unknown;
}

type SectionInput = {
  in: { json: unknown };
  out: { json: SaveSectionInput };
};

export const validateSection = defineMiddleware<AppEnv, '/content/:seccion', SectionInput>(
  async (c, next) => {
    const seccion = c.req.param('seccion');
    if (!esSeccion(seccion)) {
      throw notFound('No existe esa sección.');
    }

    const { hash, data } = parseOrThrow(saveSectionSchema(seccion), await readJson(c.req));
    c.req.addValidatedData('json', { seccion, hash, data });
    await next();
  },
);
