import { reset } from 'cloudflare:test';
import { env } from 'cloudflare:workers';
import { SECCIONES } from '@shared/content/sections';
import { afterEach, describe, expect, test } from 'vitest';
import { MAX_VERSIONS } from '../config';
import { exampleSections } from '../models/example-content';
import {
  contentTitled,
  example,
  kvRecordingReads,
  kvWith,
  portadaTitled,
  storedKeys,
} from '../test/content';
import { createContentRepository } from './content-repository';

const LAURA = 'laura@example.com';
const CAROLINA = 'carolina@example.com';
const HASH = /^[0-9a-f]{64}$/;

afterEach(async () => {
  await reset();
});

function createRepository(kv = env.CONTENT) {
  let seconds = 0;
  return createContentRepository(kv, {
    now: () => new Date(Date.UTC(2026, 0, 1, 0, 0, seconds++)),
  });
}

type Repository = ReturnType<typeof createRepository>;

async function savePortada(repository: Repository, titulo: string, updatedBy = LAURA) {
  const { hash } = await repository.getSection('portada');
  return repository.saveSection('portada', portadaTitled(titulo), hash, updatedBy);
}

const legacyDocument = (titulo: string) => ({
  versionId: '3f2b8c1e-9d4a-4c57-8a36-0e5d7f9b1c22',
  updatedAt: '2025-12-01T10:00:00.000Z',
  updatedBy: CAROLINA,
  content: contentTitled(titulo),
});

describe('lectura', () => {
  test('sin datos, cada sección devuelve su parte del ejemplo, sin metadatos y sin escribir', async () => {
    const all = await createRepository().getAll();

    for (const seccion of SECCIONES) {
      expect(all[seccion]).toEqual({
        data: exampleSections[seccion],
        hash: expect.stringMatching(HASH) as string,
        meta: null,
      });
    }
    expect(await storedKeys()).toEqual([]);
  });

  test('getSection devuelve lo guardado con su hash y metadatos', async () => {
    const repository = createRepository();
    const hash = await savePortada(repository, 'Estudio nuevo');

    expect(await repository.getSection('portada')).toEqual({
      data: portadaTitled('Estudio nuevo'),
      hash,
      meta: {
        versionId: expect.any(String) as string,
        updatedAt: '2026-01-01T00:00:00.000Z',
        updatedBy: LAURA,
        seccion: 'portada',
      },
    });
  });
});

describe('guardado', () => {
  test('escribe primero la versión y después current, con hash y metadatos', async () => {
    const repository = createRepository();
    const hash = await savePortada(repository, 'Estudio nuevo');
    const { meta } = await repository.getSection('portada');
    const versionKey = `content:portada:v:2026-01-01T00:00:00.000Z:${meta?.versionId}`;
    const stored = { ...meta, hash, data: portadaTitled('Estudio nuevo') };

    expect(hash).toMatch(HASH);
    expect(await storedKeys()).toEqual(['content:portada:current', versionKey]);
    expect(await env.CONTENT.get('content:portada:current', 'json')).toEqual(stored);
    expect(await env.CONTENT.get(versionKey, 'json')).toEqual(stored);
    expect((await env.CONTENT.list()).keys[1]?.metadata).toEqual(meta);
  });

  test('guardar portada y enseguida servicios-contables conserva los dos cambios', async () => {
    const repository = createRepository();
    const contablesHash = (await repository.getSection('servicios-contables')).hash;
    const contables = { ...example.areas.contable, titulo: 'Impuestos' };

    await savePortada(repository, 'Estudio nuevo', CAROLINA);
    await repository.saveSection('servicios-contables', contables, contablesHash, LAURA);

    const all = await repository.getAll();
    expect(all.portada.data).toEqual(portadaTitled('Estudio nuevo'));
    expect(all['servicios-contables'].data).toEqual(contables);
  });

  test('un hash viejo en la misma sección da 409 y conserva lo publicado', async () => {
    const repository = createRepository();
    const { hash: oldHash } = await repository.getSection('portada');
    await savePortada(repository, 'Primera', CAROLINA);

    await expect(
      repository.saveSection('portada', portadaTitled('Segunda'), oldHash, LAURA),
    ).rejects.toMatchObject({
      code: 'conflict',
      status: 409,
      message:
        'Otra persona guardó cambios en esta sección. Recargá la sección para ver la última versión.',
    });
    expect((await repository.getSection('portada')).data).toEqual(portadaTitled('Primera'));
    expect(await repository.listVersions('portada', MAX_VERSIONS)).toHaveLength(1);
  });

  test('un hash de otra sección no sirve: cada sección tiene el suyo', async () => {
    const repository = createRepository();
    const { hash: seoHash } = await repository.getSection('seo');

    await expect(
      repository.saveSection('portada', portadaTitled('Nuevo'), seoHash, LAURA),
    ).rejects.toMatchObject({ status: 409 });
  });

  test('reintentar el mismo guardado devuelve el hash publicado, sin duplicar la versión', async () => {
    const repository = createRepository();
    const { hash: oldHash } = await repository.getSection('portada');
    const hash = await savePortada(repository, 'Estudio nuevo');

    expect(
      await repository.saveSection('portada', portadaTitled('Estudio nuevo'), oldHash, LAURA),
    ).toBe(hash);
    expect(await repository.listVersions('portada', MAX_VERSIONS)).toHaveLength(1);
  });

  test('el hash no cambia si las claves llegan en otro orden', async () => {
    const repository = createRepository();
    const hash = await savePortada(repository, 'Estudio nuevo');
    const { imagenMovil, imagen, subtitulo, titulo, rotulo } = portadaTitled('Estudio nuevo');

    expect(
      await repository.saveSection(
        'portada',
        { imagenMovil, imagen, subtitulo, titulo, rotulo },
        'hash-viejo',
        LAURA,
      ),
    ).toBe(hash);
  });

  test(`al guardar la versión ${MAX_VERSIONS + 1} de una sección borra su versión más vieja y no toca las de otras`, async () => {
    const repository = createRepository();
    const { hash: seoHash } = await repository.getSection('seo');
    await repository.saveSection('seo', { ...example.seo, titulo: 'Otro' }, seoHash, LAURA);

    for (let i = 1; i <= MAX_VERSIONS + 1; i++) {
      await savePortada(repository, `Estudio ${i}`);
    }

    const portada = await repository.listVersions('portada', 100);
    expect(portada.map(({ updatedAt }) => updatedAt)).toEqual(
      [6, 5, 4, 3, 2].map((second) => `2026-01-01T00:00:0${second}.000Z`),
    );
    expect(await repository.listVersions('seo', 100)).toHaveLength(1);
  });
});

describe('versiones y resumen', () => {
  test('lista por sección de más nueva a más vieja, sin el contenido', async () => {
    const repository = createRepository();
    await savePortada(repository, 'Primera', LAURA);
    await savePortada(repository, 'Segunda', CAROLINA);

    expect(await repository.listVersions('portada', MAX_VERSIONS)).toEqual([
      expect.objectContaining({ updatedAt: '2026-01-01T00:00:01.000Z', updatedBy: CAROLINA }),
      expect.objectContaining({ updatedAt: '2026-01-01T00:00:00.000Z', updatedBy: LAURA }),
    ]);
    expect(await repository.listVersions('portada', 1)).toHaveLength(1);
    expect(await repository.listVersions('seo', MAX_VERSIONS)).toEqual([]);
  });

  test('sin sección, junta todas por fecha y deja afuera las versiones del formato viejo', async () => {
    const repository = createRepository();
    await env.CONTENT.put('content:v:2025-01-01T00:00:00.000Z:vieja', '{}', {
      metadata: { versionId: 'vieja', updatedAt: '2025-01-01T00:00:00.000Z', updatedBy: LAURA },
    });
    await savePortada(repository, 'Primera');
    const { hash } = await repository.getSection('seo');
    await repository.saveSection('seo', { ...example.seo, titulo: 'Otro' }, hash, CAROLINA);
    await savePortada(repository, 'Segunda');

    const versions = await repository.listVersions(undefined, 100);
    expect(versions.map(({ seccion }) => seccion)).toEqual(['portada', 'seo', 'portada']);
  });

  test('el resumen tiene la última modificación de cada sección, o null si nunca se guardó', async () => {
    const repository = createRepository();
    await savePortada(repository, 'Primera', LAURA);
    await savePortada(repository, 'Segunda', CAROLINA);

    const summary = await repository.getSummary();
    expect(summary.map(({ seccion }) => seccion)).toEqual([...SECCIONES]);
    expect(summary[0]).toEqual({
      seccion: 'portada',
      meta: expect.objectContaining({
        updatedAt: '2026-01-01T00:00:01.000Z',
        updatedBy: CAROLINA,
      }) as object,
    });
    expect(summary.slice(1).every(({ meta }) => meta === null)).toBe(true);
  });
});

describe('migración del documento único', () => {
  test('reparte content:current en todas las secciones con sus datos y su fecha, sin borrarlo', async () => {
    await env.CONTENT.put('content:current', JSON.stringify(legacyDocument('Estudio viejo')));

    const all = await createRepository().getAll();

    expect(all.portada.data).toEqual(portadaTitled('Estudio viejo'));
    for (const seccion of SECCIONES) {
      expect(all[seccion].meta).toEqual({
        versionId: legacyDocument('').versionId,
        updatedAt: '2025-12-01T10:00:00.000Z',
        updatedBy: CAROLINA,
        seccion,
      });
      expect(await env.CONTENT.get(`content:${seccion}:current`, 'json')).toMatchObject({
        data: all[seccion].data,
      });
    }
    expect(await storedKeys()).toHaveLength(1 + SECCIONES.length * 2);
  });

  test('repetirla no duplica nada y lo guardado después no se pisa', async () => {
    await env.CONTENT.put('content:current', JSON.stringify(legacyDocument('Estudio viejo')));
    const repository = createRepository();
    await repository.getAll();
    await savePortada(repository, 'Estudio nuevo');
    const keys = await storedKeys();

    const all = await createRepository().getAll();

    expect(await storedKeys()).toEqual(keys);
    expect(all.portada.data).toEqual(portadaTitled('Estudio nuevo'));
  });

  test('un documento viejo que no valida no se migra: se usa el ejemplo', async () => {
    await env.CONTENT.put(
      'content:current',
      JSON.stringify({ ...legacyDocument('Estudio viejo'), content: { portada: {} } }),
    );

    const all = await createRepository().getAll();

    expect(all.portada).toMatchObject({ data: example.portada, meta: null });
    expect(await storedKeys()).toEqual(['content:current']);
  });

  test('getAll lee la clave vieja una sola vez aunque falten todas las secciones', async () => {
    const { kv, reads } = kvRecordingReads();

    await createRepository(kv).getAll();

    expect(reads.filter((key) => key === 'content:current')).toHaveLength(1);
    expect(reads).toHaveLength(SECCIONES.length + 1);
  });
});

describe('fallas de KV', () => {
  const failure = () => Promise.reject(new Error('KV no responde'));

  test.each([
    ['la versión', 'content:portada:v:'],
    ['la publicación', 'content:portada:current'],
  ])('si falla al escribir %s, sigue publicado lo anterior', async (_case, failingKey) => {
    await savePortada(createRepository(), 'Anterior');
    const repository = createRepository(
      kvWith({
        put: (key: string, value: string, options?: KVNamespacePutOptions) =>
          key.startsWith(failingKey) ? failure() : env.CONTENT.put(key, value, options),
      }),
    );

    await expect(savePortada(repository, 'Nueva')).rejects.toThrow('KV no responde');

    expect((await repository.getSection('portada')).data).toEqual(portadaTitled('Anterior'));
  });

  test('si falla la limpieza, el guardado vale y el siguiente la completa', async () => {
    const repository = createRepository();
    for (let i = 1; i <= MAX_VERSIONS; i++) {
      await savePortada(repository, `Estudio ${i}`);
    }
    const failing = createContentRepository(kvWith({ delete: failure }), {
      now: () => new Date(Date.UTC(2026, 0, 2)),
    });

    await savePortada(failing, 'Nueva');

    expect((await failing.getSection('portada')).data).toEqual(portadaTitled('Nueva'));
    expect(await failing.listVersions('portada', 100)).toHaveLength(MAX_VERSIONS + 1);

    const healthy = createContentRepository(env.CONTENT, {
      now: () => new Date(Date.UTC(2026, 0, 3)),
    });
    await savePortada(healthy, 'Siguiente');

    expect(await healthy.listVersions('portada', 100)).toHaveLength(MAX_VERSIONS);
  });
});
