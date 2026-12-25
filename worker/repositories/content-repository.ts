import { contentSchema } from '@shared/content/schema';
import { type DatosSecciones, esSeccion, SECCIONES, type Seccion } from '@shared/content/sections';
import * as z from 'zod';
import { MAX_VERSIONS } from '../config';
import { conflict } from '../models/app-error';
import { toSections } from '../models/content-sections';
import { exampleSections } from '../models/example-content';
import type {
  AllSections,
  SectionMetadata,
  SectionState,
  StoredSection,
} from '../models/section-version';

const LEGACY_KEY = 'content:current';
const currentKey = (seccion: Seccion) => `content:${seccion}:current`;
const versionPrefix = (seccion: Seccion) => `content:${seccion}:v:`;

const CONFLICT_MESSAGE =
  'Otra persona guardó cambios en esta sección. Recargá la sección para ver la última versión.';

const legacySchema = z.object({
  versionId: z.string(),
  updatedAt: z.string(),
  updatedBy: z.string(),
  content: contentSchema,
});

type Legacy = z.output<typeof legacySchema>;

interface RepositoryDeps {
  now?: () => Date;
  defaults?: DatosSecciones;
}

interface KeyValue {
  key: string;
  value: string;
}

export type ContentRepository = ReturnType<typeof createContentRepository>;

export function createContentRepository(
  kv: KVNamespace,
  { now = () => new Date(), defaults = exampleSections }: RepositoryDeps = {},
) {
  async function readLegacy(): Promise<Legacy | null> {
    const legacy = legacySchema.safeParse(await kv.get(LEGACY_KEY, 'json'));
    return legacy.success ? legacy.data : null;
  }

  function lazyLegacy() {
    let pending: Promise<Legacy | null> | undefined;
    return () => (pending ??= readLegacy());
  }

  async function write<S extends Seccion>(stored: StoredSection<S>) {
    const document = JSON.stringify(stored);

    await kv.put(
      `${versionPrefix(stored.seccion)}${stored.updatedAt}:${stored.versionId}`,
      document,
      {
        metadata: metadataOf(stored),
      },
    );
    await kv.put(currentKey(stored.seccion), document);
  }

  async function migrate<S extends Seccion>(seccion: S, legacy: Legacy): Promise<StoredSection<S>> {
    const data = toSections(legacy.content)[seccion];
    const stored: StoredSection<S> = {
      versionId: legacy.versionId,
      updatedAt: legacy.updatedAt,
      updatedBy: legacy.updatedBy,
      seccion,
      hash: await hashOf(data),
      data,
    };

    await write(stored);
    return stored;
  }

  async function read<S extends Seccion>(
    seccion: S,
    legacy: () => Promise<Legacy | null>,
  ): Promise<SectionState<S>> {
    const current = await kv.get<StoredSection<S>>(currentKey(seccion), 'json');
    if (current) {
      return stateOf(current);
    }

    const old = await legacy();
    if (old) {
      return stateOf(await migrate(seccion, old));
    }

    const data = defaults[seccion];
    return { data, hash: await hashOf(data), meta: null };
  }

  const getSection = <S extends Seccion>(seccion: S) => read(seccion, lazyLegacy());

  async function getAll(): Promise<AllSections> {
    const legacy = lazyLegacy();
    const [
      portada,
      juridicos,
      contables,
      nosotras,
      profesionales,
      contactoFooter,
      seo,
      privacidad,
      avisoLegal,
    ] = await Promise.all([
      read('portada', legacy),
      read('servicios-juridicos', legacy),
      read('servicios-contables', legacy),
      read('nosotras', legacy),
      read('profesionales', legacy),
      read('contacto-footer', legacy),
      read('seo', legacy),
      read('privacidad', legacy),
      read('aviso-legal', legacy),
    ]);

    return {
      portada,
      'servicios-juridicos': juridicos,
      'servicios-contables': contables,
      nosotras,
      profesionales,
      'contacto-footer': contactoFooter,
      seo,
      privacidad,
      'aviso-legal': avisoLegal,
    };
  }

  async function deleteOldVersions(seccion: Seccion) {
    const { keys } = await kv.list({ prefix: versionPrefix(seccion) });
    await Promise.all(
      keys
        .reverse()
        .slice(MAX_VERSIONS)
        .map(({ name }) => kv.delete(name)),
    );
  }

  async function saveSection<S extends Seccion>(
    seccion: S,
    data: DatosSecciones[S],
    expectedHash: string,
    updatedBy: string,
  ): Promise<string> {
    const current = await getSection(seccion);
    const hash = await hashOf(data);

    if (hash === current.hash) {
      return hash;
    }
    if (expectedHash !== current.hash) {
      throw conflict(CONFLICT_MESSAGE);
    }

    await write({
      versionId: crypto.randomUUID(),
      updatedAt: now().toISOString(),
      updatedBy,
      seccion,
      hash,
      data,
    });

    try {
      await deleteOldVersions(seccion);
    } catch {
      // La sección ya está publicada: la limpieza se completa en el próximo guardado.
    }
    return hash;
  }

  async function listVersions(
    seccion: Seccion | undefined,
    limit: number,
  ): Promise<SectionMetadata[]> {
    const { keys } = await kv.list<SectionMetadata>({
      prefix: seccion ? versionPrefix(seccion) : 'content:',
    });

    return keys
      .flatMap(({ metadata }) => (metadata && esSeccion(metadata.seccion) ? [metadata] : []))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .slice(0, limit);
  }

  async function getSummary() {
    const all = await getAll();
    return SECCIONES.map((seccion) => ({ seccion, meta: all[seccion].meta }));
  }

  async function exportSections(): Promise<KeyValue[]> {
    const all = await getAll();
    return SECCIONES.flatMap((seccion) => {
      const { data, hash, meta } = all[seccion];
      return meta
        ? [{ key: currentKey(seccion), value: JSON.stringify({ ...meta, hash, data }) }]
        : [];
    });
  }

  return { getSection, getAll, saveSection, listVersions, getSummary, exportSections };
}

function metadataOf({
  versionId,
  updatedAt,
  updatedBy,
  seccion,
}: SectionMetadata): SectionMetadata {
  return { versionId, updatedAt, updatedBy, seccion };
}

function stateOf<S extends Seccion>(stored: StoredSection<S>): SectionState<S> {
  return { data: stored.data, hash: stored.hash, meta: metadataOf(stored) };
}

async function hashOf(data: unknown): Promise<string> {
  const digest = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(canonicalJson(data)),
  );
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

function canonicalJson(value: unknown): string {
  return JSON.stringify(value, (_key, nested: unknown) =>
    nested !== null && typeof nested === 'object' && !Array.isArray(nested)
      ? Object.fromEntries(Object.entries(nested).sort(([a], [b]) => (a < b ? -1 : 1)))
      : nested,
  );
}
