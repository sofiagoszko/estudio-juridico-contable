import { reset } from 'cloudflare:test';
import { env } from 'cloudflare:workers';
import { afterEach, describe, expect, test } from 'vitest';
import { MAX_VERSIONS } from '../config';
import { contentTitled, example, kvWith } from '../test/content';
import { createContentRepository } from './content-repository';

const LAURA = 'laura@example.com';
const CAROLINA = 'carolina@example.com';

afterEach(async () => {
  await reset();
});

function createRepository(kv = env.CONTENT) {
  let seconds = 0;
  return createContentRepository(kv, () => new Date(Date.UTC(2026, 0, 1, 0, 0, seconds++)));
}

async function saveMany(repository: ReturnType<typeof createRepository>, count: number) {
  const ids: string[] = [];
  for (let i = 1; i <= count; i++) {
    ids.push(await repository.save(contentTitled(`Estudio ${i}`), ids.at(-1) ?? null, LAURA));
  }
  return ids;
}

const storedKeys = async () => (await env.CONTENT.list()).keys.map(({ name }) => name);

test('sin datos guardados no hay versión actual', async () => {
  expect(await createRepository().getCurrent()).toBeNull();
});

test('guardar crea la versión, la publica y registra quién y cuándo', async () => {
  const repository = createRepository();

  const versionId = await repository.save(example, null, LAURA);

  const stored = {
    versionId,
    updatedAt: '2026-01-01T00:00:00.000Z',
    updatedBy: LAURA,
    content: example,
  };
  const versionKey = `content:v:2026-01-01T00:00:00.000Z:${versionId}`;
  expect(await storedKeys()).toEqual(['content:current', versionKey]);
  expect(await repository.getCurrent()).toEqual(stored);
  expect(await env.CONTENT.get(versionKey, 'json')).toEqual(stored);
});

test('lista las versiones de más nueva a más vieja, sin el contenido', async () => {
  const repository = createRepository();
  const first = await repository.save(contentTitled('Primera'), null, LAURA);
  const second = await repository.save(contentTitled('Segunda'), first, CAROLINA);

  expect(await repository.listVersions(MAX_VERSIONS)).toEqual([
    { versionId: second, updatedAt: '2026-01-01T00:00:01.000Z', updatedBy: CAROLINA },
    { versionId: first, updatedAt: '2026-01-01T00:00:00.000Z', updatedBy: LAURA },
  ]);
  expect(await repository.listVersions(1)).toHaveLength(1);
});

test('al guardar la versión 21 borra solo la más vieja', async () => {
  const repository = createRepository();

  const ids = await saveMany(repository, MAX_VERSIONS + 1);

  const versions = await repository.listVersions(100);
  expect(versions.map(({ versionId }) => versionId)).toEqual(ids.slice(1).reverse());
});

describe('concurrencia', () => {
  test.each([
    ['una versión vieja', (first: string) => first],
    ['ninguna versión', () => null],
  ])('rechaza con 409 un guardado hecho sobre %s', async (_case, expectedFrom) => {
    const repository = createRepository();
    const first = await repository.save(contentTitled('Primera'), null, LAURA);
    const second = await repository.save(contentTitled('Segunda'), first, CAROLINA);

    await expect(
      repository.save(contentTitled('Tercera'), expectedFrom(first), LAURA),
    ).rejects.toMatchObject({ code: 'conflict', status: 409 });

    expect((await repository.getCurrent())?.versionId).toBe(second);
    expect(await repository.listVersions(MAX_VERSIONS)).toHaveLength(2);
  });

  test('reintentar el mismo guardado devuelve la versión ya publicada, sin duplicarla', async () => {
    const repository = createRepository();
    const versionId = await repository.save(example, null, LAURA);

    expect(await repository.save(example, null, LAURA)).toBe(versionId);
    expect(await repository.listVersions(MAX_VERSIONS)).toHaveLength(1);
  });
});

describe('fallas de KV', () => {
  const failure = () => Promise.reject(new Error('KV no responde'));

  test.each([
    ['la versión', 'content:v:'],
    ['la publicación', 'content:current'],
  ])('si falla al escribir %s, sigue publicado lo anterior', async (_case, failingKey) => {
    const previous = await createRepository().save(contentTitled('Anterior'), null, LAURA);
    const repository = createRepository(
      kvWith({
        put: (key: string, value: string, options?: KVNamespacePutOptions) =>
          key.startsWith(failingKey) ? failure() : env.CONTENT.put(key, value, options),
      }),
    );

    await expect(repository.save(contentTitled('Nueva'), previous, LAURA)).rejects.toThrow(
      'KV no responde',
    );

    expect(await repository.getCurrent()).toMatchObject({
      versionId: previous,
      content: contentTitled('Anterior'),
    });
  });

  test('si falla la limpieza, el guardado vale y el siguiente la completa', async () => {
    const ids = await saveMany(createRepository(), MAX_VERSIONS);
    const later = () => new Date(Date.UTC(2026, 0, 2));
    const failing = createContentRepository(kvWith({ delete: failure }), later);

    const saved = await failing.save(contentTitled('Nueva'), ids.at(-1) ?? null, LAURA);

    expect((await failing.getCurrent())?.versionId).toBe(saved);
    expect(await failing.listVersions(100)).toHaveLength(MAX_VERSIONS + 1);

    const healthy = createContentRepository(env.CONTENT, () => new Date(Date.UTC(2026, 0, 3)));
    await healthy.save(contentTitled('Siguiente'), saved, LAURA);

    expect(await healthy.listVersions(100)).toHaveLength(MAX_VERSIONS);
  });
});
