import { reset } from 'cloudflare:test';
import { env } from 'cloudflare:workers';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import * as z from 'zod';
import { MAX_BACKUPS } from '../config';
import app from '../index';
import { createContentRepository } from '../repositories/content-repository';
import { listKeys } from '../repositories/r2-keys';
import { example, kvWith, portadaTitled, storedKeys } from '../test/content';

const scheduledTime = Date.UTC(2026, 11, 24, 6);
const TODAY = 'contenido/2026-12-24.json';
const IMAGE = new Uint8Array([1, 2, 3]);
const EDITOR = 'laura@example.com';

const backupSchema = z.array(z.object({ key: z.string(), value: z.string() }));

let logs: string[];

beforeEach(() => {
  logs = [];
  const record = (line: unknown) => {
    logs.push(String(line));
  };
  vi.spyOn(console, 'log').mockImplementation(record);
  vi.spyOn(console, 'error').mockImplementation(record);
});

afterEach(async () => {
  vi.restoreAllMocks();
  await reset();
});

const runBackup = (vars: Partial<Env> = {}) =>
  app.scheduled({ scheduledTime }, { ...env, ENVIRONMENT: 'production', ...vars });

const repository = () => createContentRepository(env.CONTENT);

async function savePortada(titulo = 'Título guardado') {
  const { hash } = await repository().getSection('portada');
  await repository().saveSection('portada', portadaTitled(titulo), hash, EDITOR);
}

function bucketWith(bucket: R2Bucket, overrides: Partial<R2Bucket>): R2Bucket {
  return new Proxy(bucket, {
    get(target, key): unknown {
      const value: unknown = Reflect.get(overrides, key) ?? Reflect.get(target, key);
      return typeof value === 'function' ? value.bind(target) : value;
    },
  });
}

async function readBackup() {
  const backup = await env.BACKUPS.get(TODAY);
  return backupSchema.parse(await backup?.json());
}

async function fillOldBackups(count: number) {
  const days = Array.from({ length: count }, (_, index) =>
    new Date(Date.UTC(2026, 9, 1 + index)).toISOString().slice(0, 10),
  );
  await Promise.all(days.map((day) => env.BACKUPS.put(`contenido/${day}.json`, '[]')));
  return days.map((day) => `contenido/${day}.json`);
}

describe('contenido', () => {
  test('respalda solo lo guardado, con la clave de KV de cada sección', async () => {
    await savePortada();

    await runBackup();

    expect((await readBackup()).map(({ key }) => key)).toEqual(['content:portada:current']);
    expect(JSON.parse(logs[0] ?? '')).toEqual({ event: 'backup', sections: 1, images: 0 });
  });

  test('cargar el respaldo en KV deja el contenido igual que antes', async () => {
    await savePortada();
    const before = await repository().getAll();
    await runBackup();
    const entries = await readBackup();
    await Promise.all((await storedKeys()).map((key) => env.CONTENT.delete(key)));
    expect((await repository().getSection('portada')).data).toEqual(example.portada);

    await Promise.all(entries.map(({ key, value }) => env.CONTENT.put(key, value)));

    expect(await repository().getAll()).toEqual(before);
  });

  test('repetirlo el mismo día actualiza ese respaldo, sin sumar otro', async () => {
    await savePortada('Primero');
    await runBackup();
    await savePortada('Segundo');
    await runBackup();

    expect(await listKeys(env.BACKUPS)).toEqual([TODAY]);
    expect((await readBackup())[0]?.value).toContain('Segundo');
  });
});

describe('imágenes', () => {
  test('copia las que faltan con su tipo y no vuelve a leer las que ya están', async () => {
    await savePortada();
    await env.MEDIA.put('portada/a.webp', IMAGE, { httpMetadata: { contentType: 'image/webp' } });
    await runBackup();
    await env.MEDIA.put('portada/b.webp', IMAGE);
    const get = vi.fn((key: string) => env.MEDIA.get(key));

    await runBackup({ MEDIA: bucketWith(env.MEDIA, { get }) });

    const copy = await env.BACKUPS.get('media/portada/a.webp');
    expect(new Uint8Array((await copy?.arrayBuffer()) ?? [])).toEqual(IMAGE);
    expect(copy?.httpMetadata?.contentType).toBe('image/webp');
    expect(get.mock.calls).toEqual([['portada/b.webp']]);
    expect(await listKeys(env.BACKUPS, 'media/')).toHaveLength(2);
  });

  test('copia todas aunque R2 las liste en varias páginas', async () => {
    await savePortada();
    const keys = ['a', 'b', 'c', 'd', 'e'].map((name) => `portada/${name}.webp`);
    await Promise.all(keys.map((key) => env.MEDIA.put(key, IMAGE)));
    const list = (options?: R2ListOptions) => env.MEDIA.list({ ...options, limit: 2 });

    await runBackup({ MEDIA: bucketWith(env.MEDIA, { list }) });

    expect(await listKeys(env.BACKUPS, 'media/')).toEqual(keys.map((key) => `media/${key}`));
  });
});

describe('retención', () => {
  test('conserva los más nuevos y no toca las imágenes', async () => {
    await savePortada();
    const old = await fillOldBackups(MAX_BACKUPS + 1);
    await env.BACKUPS.put('media/portada/a.webp', IMAGE);

    await runBackup();

    expect(await listKeys(env.BACKUPS, 'contenido/')).toEqual([...old.slice(2), TODAY]);
    expect(await env.BACKUPS.head('media/portada/a.webp')).not.toBeNull();
  });
});

describe('si algo falla', () => {
  test.each<[string, () => Partial<Env>]>([
    [
      'KV no responde',
      () => ({
        CONTENT: kvWith({ get: () => Promise.reject(new Error(`detalle de ${EDITOR}`)) }),
      }),
    ],
    ['KV está vacío', () => ({})],
  ])('%s: no escribe ni borra nada y lo registra sin detalles', async (_case, vars) => {
    const old = await fillOldBackups(MAX_BACKUPS + 1);

    await expect(runBackup(vars())).rejects.toThrow('backup_content_failed');

    expect(await listKeys(env.BACKUPS)).toEqual(old);
    expect(logs).toEqual([JSON.stringify({ event: 'backup', errorCode: 'backup_content_failed' })]);
  });

  test('una imagen que no se puede leer no frena el contenido, pero no se borra nada', async () => {
    await savePortada();
    await env.MEDIA.put('portada/a.webp', IMAGE);
    const old = await fillOldBackups(MAX_BACKUPS);
    const MEDIA = bucketWith(env.MEDIA, { get: () => Promise.reject(new Error('R2 caído')) });

    await expect(runBackup({ MEDIA })).rejects.toThrow('backup_media_failed');

    expect(await listKeys(env.BACKUPS)).toEqual([...old, TODAY]);
  });
});

test('un respaldo no se puede leer desde /media', async () => {
  await savePortada();
  await runBackup();

  const response = await app.request(`/media/${TODAY}`, undefined, env);

  expect(response.status).toBe(400);
});
