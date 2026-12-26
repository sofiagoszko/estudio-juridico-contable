import { reset } from 'cloudflare:test';
import { env } from 'cloudflare:workers';
import { publicContentSchema } from '@shared/content/schema';
import { afterEach, expect, test } from 'vitest';
import { createContentRepository } from '../repositories/content-repository';
import { example, portadaTitled, publicExample } from '../test/content';
import { createContentService } from './content-service';

const LAURA = 'laura@example.com';
const repository = createContentRepository(env.CONTENT);
const service = createContentService(repository, (email) => (email === LAURA ? 'Laura' : null));

afterEach(async () => {
  await reset();
});

const hashOf = async (seccion: 'portada' | 'seo') => (await repository.getSection(seccion)).hash;

test('sin datos guardados publica el ejemplo', async () => {
  expect(await service.getPublished()).toEqual(publicExample);
});

test('arma el documento completo con lo guardado en cada sección, y valida', async () => {
  await service.saveSection(
    'portada',
    portadaTitled('Estudio nuevo'),
    await hashOf('portada'),
    LAURA,
  );
  await service.saveSection('seo', { ...example.seo, titulo: 'Otro' }, await hashOf('seo'), LAURA);

  const published = await service.getPublished();

  expect(publicContentSchema.parse(published)).toEqual({
    ...publicExample,
    portada: portadaTitled('Estudio nuevo'),
    seo: { ...example.seo, titulo: 'Otro' },
  });
});

test('no guarda una sección inválida', async () => {
  await expect(
    service.saveSection('portada', portadaTitled(''), await hashOf('portada'), LAURA),
  ).rejects.toMatchObject({
    status: 400,
    fields: [{ path: 'titulo', message: 'Completá el título de la portada.' }],
  });

  expect((await env.CONTENT.list()).keys).toEqual([]);
});

test('guarda lo validado: sin espacios en los extremos', async () => {
  await service.saveSection(
    'portada',
    portadaTitled('  Estudio nuevo  '),
    await hashOf('portada'),
    LAURA,
  );

  expect((await repository.getSection('portada')).data.titulo).toBe('Estudio nuevo');
});

test('las versiones y el resumen muestran el nombre si se conoce, y si no el mail', async () => {
  await service.saveSection('portada', portadaTitled('Uno'), await hashOf('portada'), LAURA);
  await service.saveSection(
    'seo',
    { ...example.seo, titulo: 'Otro' },
    await hashOf('seo'),
    'otra@example.com',
  );

  expect((await service.listVersions('portada'))[0]).toMatchObject({ updatedBy: 'Laura' });
  expect((await service.listVersions('seo'))[0]).toMatchObject({ updatedBy: 'otra@example.com' });

  const summary = await service.getSummary();
  expect(summary.find(({ seccion }) => seccion === 'portada')).toMatchObject({
    updatedBy: 'Laura',
  });
  expect(summary.find(({ seccion }) => seccion === 'nosotras')).toEqual({
    seccion: 'nosotras',
    updatedAt: null,
    updatedBy: null,
  });
});
