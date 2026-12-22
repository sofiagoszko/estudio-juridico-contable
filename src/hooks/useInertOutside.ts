import { useEffect, type RefObject } from 'react';

export function useInertOutside(ref: RefObject<HTMLElement | null>, active: boolean) {
  useEffect(() => {
    const inside = ref.current;
    if (!active || !inside) return;

    const outside = [...document.body.children].filter(
      (element) => !element.contains(inside) && !element.hasAttribute('inert'),
    );
    outside.forEach((element) => element.setAttribute('inert', ''));
    return () => outside.forEach((element) => element.removeAttribute('inert'));
  }, [ref, active]);
}
