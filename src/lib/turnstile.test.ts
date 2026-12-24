import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { TURNSTILE_LOAD_TIMEOUT_MS, TURNSTILE_SCRIPT_URL } from '@/config';
import { loadTurnstile, type TurnstileApi } from '@/lib/turnstile';

const api: TurnstileApi = { render: () => 'widget', reset: () => {}, remove: () => {} };

const scripts = () => [
  ...document.querySelectorAll<HTMLScriptElement>(`script[src="${TURNSTILE_SCRIPT_URL}"]`),
];

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

test.each([
  ['falla la descarga', () => scripts()[0]?.dispatchEvent(new Event('error'))],
  ['el script llega sin su API', () => scripts()[0]?.dispatchEvent(new Event('load'))],
  ['nunca responde', () => vi.advanceTimersByTime(TURNSTILE_LOAD_TIMEOUT_MS)],
])('si %s, avisa y saca el script, para poder volver a intentar', async (_caso, happen) => {
  const loading = loadTurnstile();
  expect(scripts()).toHaveLength(1);

  happen();

  await expect(loading).rejects.toThrow('No se pudo cargar Turnstile.');
  expect(scripts()).toHaveLength(0);
});

test('después de una falla, otro intento carga; y una vez cargado no se vuelve a pedir', async () => {
  const failed = loadTurnstile();
  scripts()[0]?.dispatchEvent(new Event('error'));
  await expect(failed).rejects.toThrow();

  const loading = loadTurnstile();
  window.turnstile = api;
  scripts()[0]?.dispatchEvent(new Event('load'));

  await expect(loading).resolves.toBe(api);
  await expect(loadTurnstile()).resolves.toBe(api);
  expect(scripts()).toHaveLength(1);
  expect(vi.getTimerCount()).toBe(0);
});
