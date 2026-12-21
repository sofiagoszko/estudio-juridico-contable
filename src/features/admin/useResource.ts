import { useCallback, useEffect, useEffectEvent, useState } from 'react';
import { type ApiError, toApiError } from '@/lib/api';

export type ResourceState<T> =
  | { status: 'loading' }
  | { status: 'error'; error: ApiError }
  | { status: 'ready'; data: T };

export type Resource<T> = ResourceState<T> & {
  reload: () => void;
  refresh: () => void;
};

export function useResource<T>(load: (signal: AbortSignal) => Promise<T>): Resource<T> {
  const [state, setState] = useState<ResourceState<T>>({ status: 'loading' });
  const [requests, setRequests] = useState(0);
  const loadCurrent = useEffectEvent(load);

  useEffect(() => {
    const request = new AbortController();
    const showIfCurrent = (next: ResourceState<T>) => {
      if (!request.signal.aborted) setState(next);
    };

    loadCurrent(request.signal).then(
      (data) => showIfCurrent({ status: 'ready', data }),
      (error: unknown) => showIfCurrent({ status: 'error', error: toApiError(error) }),
    );
    return () => request.abort();
  }, [requests]);

  const reload = useCallback(() => {
    setState({ status: 'loading' });
    setRequests((count) => count + 1);
  }, []);

  const refresh = useCallback(() => setRequests((count) => count + 1), []);

  return { ...state, reload, refresh };
}
