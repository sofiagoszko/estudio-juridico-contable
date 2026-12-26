import { env } from 'cloudflare:workers';
import { type Content, publicContentSchema } from '@shared/content/schema';
import { SECCIONES, type Seccion } from '@shared/content/sections';
import { exampleContent, exampleSections } from '../models/example-content';
import { createContentRepository } from '../repositories/content-repository';

export const example = exampleContent;
export const publicExample = publicContentSchema.parse(exampleContent);

export const portadaTitled = (titulo: string): Content['portada'] => ({
  ...example.portada,
  titulo,
});

export async function saveExample() {
  const repository = createContentRepository(env.CONTENT);
  const save = async <S extends Seccion>(seccion: S) => {
    const { hash } = await repository.getSection(seccion);
    await repository.saveSection(seccion, exampleSections[seccion], hash, 'editora@example.com');
  };
  await Promise.all(SECCIONES.map((seccion) => save(seccion)));
}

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
