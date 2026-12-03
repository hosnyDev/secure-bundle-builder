import { createContext, useContext } from 'react';
import type { Catalog } from '../types/catalog';
import type { BundleState } from './bundleReducer';
import type { CatalogIndex } from './catalogIndex';
import type { SaveResult } from './persistence';

export interface BundleContextValue {
  catalog: Catalog;
  index: CatalogIndex;
  state: BundleState;
  /** True when the initial state came from a saved system. */
  wasRestored: boolean;
  /** When the restored system was saved, if known. */
  restoredFrom: Date | null;
  setQuantity: (productId: string, variantId: string, quantity: number) => void;
  selectVariant: (productId: string, variantId: string) => void;
  selectPlan: (planId: string | null) => void;
  toggleStep: (stepId: string) => void;
  openStep: (stepId: string) => void;
  save: () => SaveResult;
}

export const BundleContext = createContext<BundleContextValue | null>(null);

export function useBundle(): BundleContextValue {
  const value = useContext(BundleContext);
  if (!value) throw new Error('useBundle must be used inside <BundleProvider>.');
  return value;
}
