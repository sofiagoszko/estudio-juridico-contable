import { ZONA_HORARIA } from '@shared/sitio';

export interface LegalVersions {
  privacidad: string | null;
  avisoLegal: string | null;
}

export interface Acceptance {
  acceptedAt: Date;
  versions: LegalVersions | null;
}

const date = new Intl.DateTimeFormat('es-AR', {
  timeZone: ZONA_HORARIA,
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
});

const time = new Intl.DateTimeFormat('es-AR', {
  timeZone: ZONA_HORARIA,
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

const dateAndTime = (value: Date) => `${date.format(value)} a las ${time.format(value)}`;

export function acceptanceText({ acceptedAt, versions }: Acceptance): string {
  const accepted = (privacidad: string, avisoLegal: string) =>
    `El ${dateAndTime(acceptedAt)} (hora de Argentina) aceptó el uso de sus datos según la política de privacidad${privacidad} y el aviso legal${avisoLegal}.`;

  return versions
    ? accepted(versionText(versions.privacidad), versionText(versions.avisoLegal))
    : `${accepted('', '')} No se pudo consultar qué versión de los textos estaba publicada.`;
}

const versionText = (updatedAt: string | null) =>
  updatedAt
    ? ` (versión del ${dateAndTime(new Date(updatedAt))})`
    : ' (texto provisorio, todavía sin publicar desde el panel)';
