import { type ReactNode, useCallback, useMemo, useReducer, useState } from 'react';
import type { Catalog } from '../types/catalog';
import { createBundleReducer } from './bundleReducer';
import { buildCatalogIndex } from './catalogIndex';
import { BundleContext, type BundleContextValue } from './bundleContext';
import { initialConfiguration, saveSystem } from './persistence';

export function BundleProvider({ catalog, children }: { catalog: Catalog; children: ReactNode }) {
  const index = useMemo(() => buildCatalogIndex(catalog), [catalog]);
  const reducer = useMemo(() => createBundleReducer(index), [index]);

  // Computed once: whether we restored a saved system, and the starting state.
  const [initial] = useState(() => initialConfiguration(index));
  const [state, dispatch] = useReducer(reducer, initial.configuration);

  const setQuantity = useCallback(
    (productId: string, variantId: string, quantity: number) =>
      dispatch({ type: 'setQuantity', productId, variantId, quantity }),
    [],
  );
  const selectVariant = useCallback(
    (productId: string, variantId: string) =>
      dispatch({ type: 'selectVariant', productId, variantId }),
    [],
  );
  const selectPlan = useCallback(
    (planId: string | null) => dispatch({ type: 'selectPlan', planId }),
    [],
  );
  const toggleStep = useCallback((stepId: string) => dispatch({ type: 'toggleStep', stepId }), []);
  const openStep = useCallback((stepId: string) => dispatch({ type: 'openStep', stepId }), []);
  const save = useCallback(() => saveSystem(state, index), [state, index]);

  const value = useMemo<BundleContextValue>(
    () => ({
      catalog,
      index,
      state,
      restoredFrom: initial.restored ? initial.savedAt : null,
      wasRestored: initial.restored,
      setQuantity,
      selectVariant,
      selectPlan,
      toggleStep,
      openStep,
      save,
    }),
    [
      catalog,
      index,
      state,
      initial,
      setQuantity,
      selectVariant,
      selectPlan,
      toggleStep,
      openStep,
      save,
    ],
  );

  return <BundleContext.Provider value={value}>{children}</BundleContext.Provider>;
}
