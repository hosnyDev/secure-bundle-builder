import type { Configuration } from '../types/catalog';
import { type CatalogIndex, clampQuantity, findVariant, DEFAULT_VARIANT_ID } from './catalogIndex';

export type BundleState = Configuration;

export type BundleAction =
  | { type: 'setQuantity'; productId: string; variantId: string; quantity: number }
  | { type: 'selectVariant'; productId: string; variantId: string }
  | { type: 'selectPlan'; planId: string | null }
  | { type: 'toggleStep'; stepId: string }
  | { type: 'openStep'; stepId: string };

/**
 * Builds the reducer for a given catalog. The catalog is needed to validate ids
 * and to clamp quantities to each product's min/max.
 */
export function createBundleReducer(index: CatalogIndex) {
  return function bundleReducer(state: BundleState, action: BundleAction): BundleState {
    switch (action.type) {
      case 'setQuantity': {
        const product = index.productsById.get(action.productId);
        if (!product) return state;
        const isValidVariant = product.variants?.length
          ? Boolean(findVariant(product, action.variantId))
          : action.variantId === DEFAULT_VARIANT_ID;
        if (!isValidVariant) return state;

        const quantity = clampQuantity(product, action.quantity);
        const current = state.quantities[product.id]?.[action.variantId] ?? 0;
        if (quantity === current) return state;

        return {
          ...state,
          quantities: {
            ...state.quantities,
            [product.id]: { ...state.quantities[product.id], [action.variantId]: quantity },
          },
        };
      }

      case 'selectVariant': {
        const product = index.productsById.get(action.productId);
        if (!product || !findVariant(product, action.variantId)) return state;
        if (state.activeVariants[product.id] === action.variantId) return state;
        return {
          ...state,
          activeVariants: { ...state.activeVariants, [product.id]: action.variantId },
        };
      }

      case 'selectPlan': {
        if (action.planId !== null && !index.plansById.has(action.planId)) return state;
        if (state.planId === action.planId) return state;
        return { ...state, planId: action.planId };
      }

      case 'toggleStep': {
        if (!index.stepsById.has(action.stepId)) return state;
        // Single-open accordion: clicking the open step collapses it.
        return { ...state, openStepId: state.openStepId === action.stepId ? null : action.stepId };
      }

      case 'openStep': {
        if (!index.stepsById.has(action.stepId) || state.openStepId === action.stepId) return state;
        return { ...state, openStepId: action.stepId };
      }

      default:
        return state;
    }
  };
}
