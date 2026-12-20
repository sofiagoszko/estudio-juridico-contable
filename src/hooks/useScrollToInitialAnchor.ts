import { useEffect } from 'react';

export function useScrollToInitialAnchor() {
  useEffect(() => {
    const id = window.location.hash.slice(1);

    document.getElementById(id)?.scrollIntoView({ behavior: 'instant' });
  }, []);
}
