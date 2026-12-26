import { type DatosSecciones, esSeccion, SECCIONES, type Seccion } from '@shared/content/sections';
import { MAX_VERSIONS } from '../config';
import { conflict, incompleteContent } from '../models/app-error';
import { exampleSections } from '../models/example-content';
import type {
  AllSections,
  SectionMetadata,
  SectionState,
  StoredSection,
} from '../models/section-version';

const currentKey = (seccion: Seccion) => `content:${seccion}:current`;
const versionPrefix = (seccion: Seccion) => `content:${seccion}:v:`;

const CONFLICT_MESSAGE =
  'Otra persona guardó cambios en esta sección. Recargá la sección para ver la última versión.';

interface RepositoryDeps {
  now?: () => Date;
  defaults?: DatosSecciones | null;
}

interface KeyValue {
  key: string;
  value: string;
}

export type ContentRepository = ReturnType<typeof createContentRepository>;

export const createPublicContentRepository = ({
  CONTENT,
  ENVIRONMENT,
}: Pick<Env, 'CONTENT' | 'ENVIRONMENT'>) =>
  createContentRepository(CONTENT, {
    defaults: ENVIRONMENT === 'local' ? exampleSections : null,
  });

export function createContentRepository(
  kv: KVNamespace,
  { now = () => new Date(), defaults = exampleSections }: RepositoryDeps = {},
) {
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

  async function getSection<S extends Seccion>(seccion: S): Promise<SectionState<S>> {
    const current = await kv.get<StoredSection<S>>(currentKey(seccion), 'json');
    if (current) {
      return stateOf(current);
    }
    if (!defaults) {
      throw incompleteContent();
    }

    const data = defaults[seccion];
    return { data, hash: await hashOf(data), meta: null };
  }

  async function getAll(): Promise<AllSections> {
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
      getSection('portada'),
      getSection('servicios-juridicos'),
      getSection('servicios-contables'),
      getSection('nosotras'),
      getSection('profesionales'),
      getSection('contacto-footer'),
      getSection('seo'),
      getSection('privacidad'),
      getSection('aviso-legal'),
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

    if (current.meta && hash === current.hash) {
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
