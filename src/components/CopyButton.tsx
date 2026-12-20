import { useEffect, useState } from 'react';
import { CheckIcon } from '@/components/icons';
import { COPY_FEEDBACK_MS } from '@/config';

const TEXTS = {
  idle: { button: 'Copiar', announcement: '' },
  copied: { button: 'Copiado', announcement: 'Copiado' },
  failed: {
    button: 'No se copió',
    announcement: 'No se pudo copiar. Seleccioná el texto y copialo a mano.',
  },
};

interface CopyButtonProps {
  value: string;
  description: string;
}

export function CopyButton({ value, description }: CopyButtonProps) {
  const [status, setStatus] = useState<keyof typeof TEXTS>('idle');
  const { button, announcement } = TEXTS[status];

  useEffect(() => {
    if (status === 'idle') return;
    const timer = setTimeout(() => setStatus('idle'), COPY_FEEDBACK_MS);
    return () => clearTimeout(timer);
  }, [status]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setStatus('copied');
    } catch {
      setStatus('failed');
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => void copy()}
        aria-label={`${button} ${description}`}
        className="inline-flex min-h-11 min-w-24 cursor-pointer items-center justify-center gap-1.5 rounded border border-ink-500 bg-white px-3 text-ui-sm font-semibold text-night-900 transition-colors hover:border-night-900 hover:bg-mist-100"
      >
        {status === 'copied' && <CheckIcon />}
        {button}
      </button>
      <span role="status" className="sr-only">
        {announcement}
      </span>
    </>
  );
}
