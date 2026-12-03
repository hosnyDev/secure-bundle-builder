import type { Catalog, Plan, Product, Step, Variant } from '../types/catalog';

/** Variant id used for products that have no colour options. */
export const DEFAULT_VARIANT_ID = 'default';

const DEFAULT_MAX_QUANTITY = 10;

/** Lookup tables built once per catalog so selectors and the reducer stay O(1). */
export interface CatalogIndex {
  catalog: Catalog;
  productsById: Map<string, Product>;
  plansById: Map<string, Plan>;
  stepsById: Map<string, Step>;
}

export function buildCatalogIndex(catalog: Catalog): CatalogIndex {
  return {
    catalog,
    productsById: new Map(catalog.products.map((product: Product) => [product.id, product])),
    plansById: new Map(catalog.plans.map((plan: Plan) => [plan.id, plan])),
    stepsById: new Map(catalog.steps.map((step: Step) => [step.id, step])),
  };
}

/** Variant ids a product can hold quantities for, in display order. */
export function variantIdsOf(product: Product): string[] {
  return product.variants?.length
    ? product.variants.map((variant: Variant) => variant.id)
    : [DEFAULT_VARIANT_ID];
}

export function findVariant(product: Product, variantId: string): Variant | undefined {
  return product.variants?.find((variant: Variant) => variant.id === variantId);
}

export function quantityBounds(product: Product): { min: number; max: number } {
  const min = Math.max(0, product.minQuantity ?? 0);
  const max = Math.max(min, product.maxQuantity ?? DEFAULT_MAX_QUANTITY);
  return { min, max };
}

export function clampQuantity(product: Product, quantity: number): number {
  const { min, max } = quantityBounds(product);
  if (!Number.isFinite(quantity)) return min;
  return Math.min(max, Math.max(min, Math.trunc(quantity)));
}
