import { useCallback, useEffect, useState } from 'react';
import type { PublicContent } from '@shared/content/schema';

type ContentState =
  { status: 'loading' } | { status: 'error' } | { status: 'ready'; content: PublicContent };

export function useContent(
  load: (signal: AbortSignal) => Promise<PublicContent>,
): ContentState & { retry: () => void } {
  const [state, setState] = useState<ContentState>({ status: 'loading' });
  const [retries, setRetries] = useState(0);

  useEffect(() => {
    const request = new AbortController();
    const showIfCurrent = (next: ContentState) => {
      if (!request.signal.aborted) setState(next);
    };

    load(request.signal).then(
      (content) => showIfCurrent({ status: 'ready', content }),
      () => showIfCurrent({ status: 'error' }),
    );
    return () => request.abort();
  }, [load, retries]);

  const retry = useCallback(() => {
    setState({ status: 'loading' });
    setRetries((count) => count + 1);
  }, []);

  return { ...state, retry };
}
