import { useEffect, useEffectEvent } from 'react';

export function useEscapeKey(active: boolean, onEscape: () => void) {
  const handleKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (event.key === 'Escape') onEscape();
  });

  useEffect(() => {
    if (!active) return;
    const listener = (event: KeyboardEvent) => handleKeyDown(event);

    document.addEventListener('keydown', listener);
    return () => document.removeEventListener('keydown', listener);
  }, [active]);
}
