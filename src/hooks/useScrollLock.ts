import { useEffect } from 'react';

export function useScrollLock(active: boolean) {
  useEffect(() => {
    if (!active) return;
    const { style } = document.documentElement;
    const previous = style.overflow;

    style.overflow = 'hidden';
    return () => {
      style.overflow = previous;
    };
  }, [active]);
}
