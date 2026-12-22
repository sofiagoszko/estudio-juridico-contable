import { env } from 'cloudflare:workers';
import type { Content } from '@shared/content/schema';
import { exampleContent } from '../models/example-content';

export const example = exampleContent;

export const portadaTitled = (titulo: string): Content['portada'] => ({
  ...example.portada,
  titulo,
});

export const contentTitled = (titulo: string): Content => ({
  ...example,
  portada: portadaTitled(titulo),
});

export function kvWith(overrides: Partial<KVNamespace>): KVNamespace {
  return new Proxy(env.CONTENT, {
    get(target, key): unknown {
      const value: unknown = Reflect.get(overrides, key) ?? Reflect.get(target, key);
      return typeof value === 'function' ? value.bind(target) : value;
    },
  });
}

export function kvRecordingReads() {
  const reads: string[] = [];
  const kv = new Proxy(env.CONTENT, {
    get(target, key): unknown {
      const value: unknown = Reflect.get(target, key);
      if (typeof value !== 'function') {
        return value;
      }
      if (key !== 'get') {
        return value.bind(target);
      }
      return (name: string, ...rest: unknown[]): unknown => {
        reads.push(name);
        return Reflect.apply(value, target, [name, ...rest]);
      };
    },
  });
  return { kv, reads };
}

export const storedKeys = async () => (await env.CONTENT.list()).keys.map(({ name }) => name);
