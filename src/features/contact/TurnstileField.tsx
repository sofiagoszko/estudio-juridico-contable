import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { FieldError } from '@/components/FieldError';
import { TURNSTILE_SITE_KEY } from '@/config';
import type { LoadTurnstile, TurnstileApi } from '@/lib/turnstile';

const LOAD_ERROR =
  'No pudimos cargar la verificación antispam. Revisá tu conexión y recargá la página.';

interface TurnstileFieldProps {
  loadTurnstile: LoadTurnstile;
  onToken: (token: string) => void;
  resetKey: number;
  error?: string;
}

export function TurnstileField({ loadTurnstile, onToken, resetKey, error }: TurnstileFieldProps) {
  const container = useRef<HTMLDivElement>(null);
  const widget = useRef<{ api: TurnstileApi; id: string } | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const handleToken = useEffectEvent(onToken);

  useEffect(() => {
    let cancelled = false;

    loadTurnstile().then(
      (api) => {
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
      },
      () => {
        if (!cancelled) setLoadFailed(true);
      },
    );

    return () => {
      cancelled = true;
      if (widget.current) {
        widget.current.api.remove(widget.current.id);
        widget.current = null;
      }
    };
  }, [loadTurnstile]);

  // El token se usa una sola vez: después de cada intento hay que pedir otro.
  useEffect(() => {
    if (resetKey > 0 && widget.current) {
      widget.current.api.reset(widget.current.id);
    }
  }, [resetKey]);

  return (
    <div className="flex flex-col gap-2">
      <div ref={container} />
      <div aria-live="polite">
        {loadFailed && <FieldError>{LOAD_ERROR}</FieldError>}
        {error && <FieldError>{error}</FieldError>}
      </div>
    </div>
  );
}
