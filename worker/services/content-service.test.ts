import { reset } from 'cloudflare:test';
import { env } from 'cloudflare:workers';
import { afterEach, expect, test } from 'vitest';
import { createContentRepository } from '../repositories/content-repository';
import { contentTitled, example } from '../test/content';
import { createContentService } from './content-service';

const service = createContentService(createContentRepository(env.CONTENT));

afterEach(async () => {
  await reset();
});

test('sin datos guardados devuelve el ejemplo, sin versión', async () => {
  expect(await service.getPublished()).toEqual({ versionId: null, content: example });
});

test('devuelve lo publicado, sin los metadatos internos', async () => {
  const content = contentTitled('Estudio nuevo');
  const versionId = await service.save(content, null, 'laura@example.com');

  expect(await service.getPublished()).toEqual({ versionId, content });
  expect(await service.listVersions()).toMatchObject([
    { versionId, updatedBy: 'laura@example.com' },
  ]);
});

test('no guarda un contenido inválido', async () => {
  await expect(service.save(contentTitled(''), null, 'laura@example.com')).rejects.toMatchObject({
    status: 400,
    fields: [{ path: 'portada.titulo', message: 'Completá el título de la portada.' }],
  });

  expect((await env.CONTENT.list()).keys).toEqual([]);
});
