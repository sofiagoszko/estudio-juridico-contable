import { useEffect, useEffectEvent, type RefObject } from 'react';

export function useClickOutside(
  ref: RefObject<HTMLElement | null>,
  active: boolean,
  onClickOutside: () => void,
) {
  const handlePointerDown = useEffectEvent((event: PointerEvent) => {
    if (event.target instanceof Node && !ref.current?.contains(event.target)) onClickOutside();
  });

  useEffect(() => {
    if (!active) return;
    const listener = (event: PointerEvent) => handlePointerDown(event);

    document.addEventListener('pointerdown', listener);
    return () => document.removeEventListener('pointerdown', listener);
  }, [active]);
}
