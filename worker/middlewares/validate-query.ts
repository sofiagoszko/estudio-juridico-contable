import { defineMiddleware } from 'hono/handler';
import type * as z from 'zod';
import type { AppEnv } from '../app-env';
import { parseOrThrow } from '../models/validation';

type QueryInput<Schema extends z.ZodType> = {
  in: { query: z.input<Schema> };
  out: { query: z.output<Schema> };
};

export const validateQuery = <Schema extends z.ZodType<object>>(schema: Schema) =>
  defineMiddleware<AppEnv, string, QueryInput<Schema>>(async (c, next) => {
    c.req.addValidatedData('query', parseOrThrow(schema, c.req.query()));
    await next();
  });
