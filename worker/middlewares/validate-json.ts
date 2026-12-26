import type { HonoRequest } from 'hono';
import { defineMiddleware } from 'hono/handler';
import type * as z from 'zod';
import type { AppEnv } from '../app-env';
import { badRequest } from '../models/app-error';
import { parseOrThrow } from '../models/validation';

type JsonInput<Schema extends z.ZodType> = {
  in: { json: z.input<Schema> };
  out: { json: z.output<Schema> };
};

export const readJson = (request: HonoRequest) =>
  request.json<unknown>().catch(() => {
    throw badRequest('No pudimos leer los datos enviados.');
  });

export const validateJson = <Schema extends z.ZodType<object>>(schema: Schema) =>
  defineMiddleware<AppEnv, string, JsonInput<Schema>>(async (c, next) => {
    c.req.addValidatedData('json', parseOrThrow(schema, await readJson(c.req)));
    await next();
  });
