import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { Button } from '@/components/Button';
import { FieldError } from '@/components/FieldError';
import { TURNSTILE_LOAD_MARGIN, TURNSTILE_SITE_KEY } from '@/config';
import { useNearScreen } from '@/hooks/useNearScreen';
import type { LoadTurnstile, TurnstileApi } from '@/lib/turnstile';

const LOAD_ERROR =
  'No pudimos cargar la verificación antispam. Revisá tu conexión y probá de nuevo.';

interface TurnstileFieldProps {
  loadTurnstile: LoadTurnstile;
  onToken: (token: string) => void;
  resetKey: number;
  error?: string;
}

export function TurnstileField({ loadTurnstile, onToken, resetKey, error }: TurnstileFieldProps) {
  const container = useRef<HTMLDivElement>(null);
  const widget = useRef<{ api: TurnstileApi; id: string } | null>(null);
  const field = useRef<HTMLDivElement>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const near = useNearScreen(field, TURNSTILE_LOAD_MARGIN);
  const handleToken = useEffectEvent(onToken);

  const retry = () => {
    setLoadFailed(false);
    setAttempt((count) => count + 1);
    field.current?.focus();
  };

  useEffect(() => {
    if (!near) return;
    let cancelled = false;

    loadTurnstile()
      .then((api) => {
        const element = container.current;
        if (cancelled || !element) return;

        const id = api.render(element, {
          sitekey: TURNSTILE_SITE_KEY,
          language: 'es',
          size: 'flexible',
          callback: (token) => handleToken(token),
          'expired-callback': () => handleToken(''),
          'error-callback': () => handleToken(''),
        });
        if (id) widget.current = { api, id };
      })
      .catch(() => {
        if (!cancelled) setLoadFailed(true);
      });

    return () => {
      cancelled = true;
      if (widget.current) {
        widget.current.api.remove(widget.current.id);
        widget.current = null;
      }
    };
  }, [loadTurnstile, attempt, near]);

  // El token se usa una sola vez: después de cada intento hay que pedir otro.
  useEffect(() => {
    if (resetKey > 0 && widget.current) {
      widget.current.api.reset(widget.current.id);
    }
  }, [resetKey]);

  return (
    <div ref={field} tabIndex={-1} className="flex flex-col items-start gap-2 outline-none">
      <div ref={container} className={`w-full ${loadFailed ? '' : 'min-h-18.5'}`} />
      <div aria-live="polite">
        {loadFailed && <FieldError>{LOAD_ERROR}</FieldError>}
        {error && !loadFailed && <FieldError>{error}</FieldError>}
      </div>
      {loadFailed && (
        <Button variant="secondary" size="small" onClick={retry}>
          Reintentar
        </Button>
      )}
    </div>
  );
}
