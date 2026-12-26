import { TURNSTILE_LOAD_TIMEOUT_MS, TURNSTILE_SCRIPT_URL } from '@/config';

export interface TurnstileRenderOptions {
  sitekey: string;
  language: string;
  size: 'flexible';
  callback: (token: string) => void;
  'expired-callback': () => void;
  'error-callback': () => void;
}

export interface TurnstileApi {
  render(container: HTMLElement, options: TurnstileRenderOptions): string | undefined;
  reset(widgetId: string): void;
  remove(widgetId: string): void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

export type LoadTurnstile = () => Promise<TurnstileApi>;

let pending: Promise<TurnstileApi> | undefined;

export const loadTurnstile: LoadTurnstile = () => {
  pending ??= new Promise<TurnstileApi>((resolve, reject) => {
    if (window.turnstile) {
      resolve(window.turnstile);
      return;
    }

    const script = document.createElement('script');
    script.src = TURNSTILE_SCRIPT_URL;
    script.async = true;
    const fail = () => {
      clearTimeout(timer);
      pending = undefined;
      script.remove();
      reject(new Error('No se pudo cargar Turnstile.'));
    };
    const timer = setTimeout(fail, TURNSTILE_LOAD_TIMEOUT_MS);
    script.onload = () => {
      if (!window.turnstile) {
        fail();
        return;
      }
      clearTimeout(timer);
      resolve(window.turnstile);
    };
    script.onerror = fail;
    document.head.append(script);
  });
  return pending;
};
