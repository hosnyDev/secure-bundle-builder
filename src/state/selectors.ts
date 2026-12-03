import type { Category, Cents, Plan, Product, Step, Variant } from '../types/catalog';
import type { BundleState } from './bundleReducer';
import { type CatalogIndex, DEFAULT_VARIANT_ID, findVariant, variantIdsOf } from './catalogIndex';

/** The variant the product card is currently bound to. */
export function activeVariantId(state: BundleState, product: Product): string {
  const selected = state.activeVariants[product.id];
  if (selected && findVariant(product, selected)) return selected;
  return product.variants?.[0]?.id ?? DEFAULT_VARIANT_ID;
}

export function quantityOf(state: BundleState, productId: string, variantId: string): number {
  return state.quantities[productId]?.[variantId] ?? 0;
}

/** Sum across every variant of a product. Drives the card's "selected" state. */
export function productTotalQuantity(state: BundleState, product: Product): number {
  return variantIdsOf(product).reduce(
    (sum: number, variantId: string) => sum + quantityOf(state, product.id, variantId),
    0,
  );
}

/** Distinct products (not units) chosen in a step. A plan step counts the chosen plan. */
export function stepSelectedCount(state: BundleState, step: Step, index: CatalogIndex): number {
  if (step.kind === 'plans') {
    return state.planId !== null && step.planIds.includes(state.planId) ? 1 : 0;
  }
  return step.productIds.filter((productId: string) => {
    const product = index.productsById.get(productId);
    return product ? productTotalQuantity(state, product) > 0 : false;
  }).length;
}

export interface ReviewLine {
  key: string;
  product: Product;
  variant: Variant | undefined;
  variantId: string;
  quantity: number;
  title: string;
  /** Only set when two or more colours of the same product are in the system. */
  variantLabel?: string;
  image: string;
  lineCents: Cents;
  lineCompareAtCents?: Cents;
}

export interface ReviewGroup {
  category: Category;
  lines: ReviewLine[];
}

function lineImage(product: Product, variant: Variant | undefined): string {
  if (!variant) return product.image;
  if (variant.image) return variant.image;
  // The first colour is the one pictured in the main product photo.
  return variant.id === product.variants?.[0]?.id ? product.image : variant.swatch;
}

/** One line per product variant with a quantity above zero, grouped by category. */
export function reviewGroups(state: BundleState, index: CatalogIndex): ReviewGroup[] {
  const { categories, products } = index.catalog;
  return categories
    .map((category: Category) => {
      const lines: ReviewLine[] = [];
      products
        .filter((product: Product) => product.categoryId === category.id)
        .forEach((product: Product) => {
          const variantIds = variantIdsOf(product).filter(
            (variantId: string) => quantityOf(state, product.id, variantId) > 0,
          );
          const showVariantLabel = variantIds.length > 1;
          variantIds.forEach((variantId: string) => {
            const quantity = quantityOf(state, product.id, variantId);
            const variant = findVariant(product, variantId);
            lines.push({
              key: `${product.id}:${variantId}`,
              product,
              variant,
              variantId,
              quantity,
              title: product.reviewTitle ?? product.title,
              variantLabel: showVariantLabel ? variant?.label : undefined,
              image: lineImage(product, variant),
              lineCents: product.priceCents * quantity,
              lineCompareAtCents:
                product.compareAtCents !== undefined
                  ? product.compareAtCents * quantity
                  : undefined,
            });
          });
        });
      return { category, lines };
    })
    .filter((group: ReviewGroup) => group.lines.length > 0);
}

export function selectedPlan(state: BundleState, index: CatalogIndex): Plan | undefined {
  return state.planId ? index.plansById.get(state.planId) : undefined;
}

export interface Totals {
  totalCents: Cents;
  /** What the same system would cost without discounts. */
  compareAtTotalCents: Cents;
  savingsCents: Cents;
  perMonthCents: Cents;
}

/**
 * Totals follow the arithmetic in the design: the struck-through total is the sum of
 * every line's compare-at price (falling back to its price) plus the plan. Shipping
 * contributes its actual price, so free shipping isn't counted as a saving.
 */
export function totals(state: BundleState, index: CatalogIndex): Totals {
  const lines = reviewGroups(state, index).flatMap((group: ReviewGroup) => group.lines);
  const plan = selectedPlan(state, index);
  const shipping = index.catalog.shipping.priceCents;

  const itemsCents = lines.reduce((sum: number, line: ReviewLine) => sum + line.lineCents, 0);
  const itemsCompareCents = lines.reduce(
    (sum: number, line: ReviewLine) => sum + (line.lineCompareAtCents ?? line.lineCents),
    0,
  );
  const planCents = plan?.priceCents ?? 0;
  const planCompareCents = plan ? (plan.compareAtCents ?? plan.priceCents) : 0;

  const totalCents = itemsCents + planCents + shipping;
  const compareAtTotalCents = itemsCompareCents + planCompareCents + shipping;
  const months = Math.max(1, index.catalog.financing.months);

  return {
    totalCents,
    compareAtTotalCents,
    savingsCents: Math.max(0, compareAtTotalCents - totalCents),
    perMonthCents: Math.ceil(totalCents / months),
  };
}
