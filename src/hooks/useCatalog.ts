import { useCallback, useEffect, useState } from 'react';
import { fetchCatalog } from '../api/catalog';
import type { Catalog } from '../types/catalog';

type CatalogState =
  { status: 'loading' } | { status: 'error'; error: Error } | { status: 'ready'; catalog: Catalog };

export function useCatalog(): CatalogState & { retry: () => void } {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<CatalogState>({ status: 'loading' });

  useEffect(() => {
    const controller = new AbortController();
    fetchCatalog(controller.signal)
      .then((catalog: Catalog) => setState({ status: 'ready', catalog }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setState({
          status: 'error',
          error: error instanceof Error ? error : new Error(String(error)),
        });
      });
    return () => controller.abort();
  }, [attempt]);

  const retry = useCallback(() => {
    setState({ status: 'loading' });
    setAttempt((count: number) => count + 1);
  }, []);

  return { ...state, retry };
}
