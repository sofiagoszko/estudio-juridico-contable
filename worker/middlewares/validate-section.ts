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

type SectionParamInput = {
  in: { param: { seccion: string } };
  out: { param: { seccion: Seccion } };
};

function sectionOrThrow(seccion: string): Seccion {
  if (!esSeccion(seccion)) {
    throw notFound('No existe esa sección.');
  }
  return seccion;
}

export const validateSectionParam = defineMiddleware<
  AppEnv,
  '/content/:seccion',
  SectionParamInput
>(async (c, next) => {
  c.req.addValidatedData('param', { seccion: sectionOrThrow(c.req.param('seccion')) });
  await next();
});

export const validateSection = defineMiddleware<AppEnv, '/content/:seccion', SectionInput>(
  async (c, next) => {
    const seccion = sectionOrThrow(c.req.param('seccion'));

    const { hash, data } = parseOrThrow(saveSectionSchema(seccion), await readJson(c.req));
    c.req.addValidatedData('json', { seccion, hash, data });
    await next();
  },
);
