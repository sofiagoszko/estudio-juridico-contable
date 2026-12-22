import { ADMIN_TIME_ZONE } from '@/config';

const DAY_MS = 24 * 60 * 60 * 1000;

const dayKey = new Intl.DateTimeFormat('en-CA', {
  timeZone: ADMIN_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

const dayAndMonth = new Intl.DateTimeFormat('es-AR', {
  timeZone: ADMIN_TIME_ZONE,
  day: 'numeric',
  month: 'long',
});

const fullDate = new Intl.DateTimeFormat('es-AR', {
  timeZone: ADMIN_TIME_ZONE,
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

export function lastModifiedText(
  updatedAt: string | null,
  updatedBy: string | null,
  now: Date,
): string {
  if (!updatedAt || !updatedBy) {
    return 'Sin cambios todavía';
  }
  return `Modificado ${whenText(new Date(updatedAt), now)} por ${updatedBy}`;
}

function whenText(date: Date, now: Date): string {
  const day = dayKey.format(date);

  if (day === dayKey.format(now)) return 'hoy';
  if (day === dayKey.format(new Date(now.getTime() - DAY_MS))) return 'ayer';

  const sameYear = day.slice(0, 4) === dayKey.format(now).slice(0, 4);
  return `el ${(sameYear ? dayAndMonth : fullDate).format(date)}`;
}
