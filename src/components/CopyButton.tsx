import { useEffect, useState } from 'react';
import { CheckIcon, CopyIcon, ErrorIcon } from '@/components/icons';
import { COPY_FEEDBACK_MS } from '@/config';

const STATES = {
  idle: { label: 'Copiar', icon: <CopyIcon />, announcement: '' },
  copied: { label: 'Copiado', icon: <CheckIcon />, announcement: 'Copiado' },
  failed: {
    label: 'No se copió',
    icon: <ErrorIcon />,
    announcement: 'No se pudo copiar. Seleccioná el texto y copialo a mano.',
  },
};

interface CopyButtonProps {
  value: string;
  description: string;
}

export function CopyButton({ value, description }: CopyButtonProps) {
  const [status, setStatus] = useState<keyof typeof STATES>('idle');
  const { label, icon, announcement } = STATES[status];
  const name = `${label} ${description}`;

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
        aria-label={name}
        title={name}
        className="inline-flex size-11 flex-none cursor-pointer items-center justify-center rounded text-ink-600 transition-colors hover:text-night-900"
      >
        {icon}
      </button>
      <span role="status" className="sr-only">
        {announcement}
      </span>
    </>
  );
}
