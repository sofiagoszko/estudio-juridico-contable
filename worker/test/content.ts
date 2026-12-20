import { env } from 'cloudflare:workers';
import ejemplo from '@shared/content/ejemplo.json';
import { type Content, contentSchema } from '@shared/content/schema';

export const example = contentSchema.parse(ejemplo);

export const contentTitled = (titulo: string): Content => ({
  ...example,
  portada: { ...example.portada, titulo },
});

export function kvWith(overrides: Partial<KVNamespace>): KVNamespace {
  return new Proxy(env.CONTENT, {
    get(target, key): unknown {
      const value: unknown = Reflect.get(overrides, key) ?? Reflect.get(target, key);
      return typeof value === 'function' ? value.bind(target) : value;
    },
  });
}
