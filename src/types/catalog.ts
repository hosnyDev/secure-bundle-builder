/** Money is always stored as integer cents to avoid floating-point drift. */
export type Cents = number;

export type StepIcon = 'camera' | 'plan' | 'sensors' | 'protection';

interface StepBase {
  id: string;
  title: string;
  icon: StepIcon;
  /** Label of the button at the bottom of the expanded step. */
  nextLabel: string;
}

export interface ProductStep extends StepBase {
  kind: 'products';
  productIds: string[];
}

export interface PlanStep extends StepBase {
  kind: 'plans';
  planIds: string[];
  /** When present, the step offers an explicit "no plan" choice. */
  noPlanLabel?: string;
}

export type Step = ProductStep | PlanStep;

export interface Category {
  id: string;
  label: string;
}

export interface Variant {
  id: string;
  label: string;
  /** Small thumbnail shown inside the colour chip. */
  swatch: string;
  /** Full product photo for this colour, when one exists. */
  image?: string;
}

export interface Product {
  id: string;
  categoryId: string;
  title: string;
  /** Overrides the title in the review panel, e.g. "Wyze Sense Hub (Required)". */
  reviewTitle?: string;
  description: string;
  learnMoreUrl?: string;
  badge?: string;
  image: string;
  priceCents: Cents;
  compareAtCents?: Cents;
  variants?: Variant[];
  minQuantity?: number;
  maxQuantity?: number;
}

export interface Plan {
  id: string;
  /** Rendered in the default text colour ("Cam"). */
  brand: string;
  /** Rendered in the brand colour ("Unlimited"). */
  tier: string;
  description: string;
  learnMoreUrl?: string;
  priceCents: Cents;
  compareAtCents?: Cents;
  interval: 'mo';
}

/** quantities[productId][variantId] = count. Products without variants use DEFAULT_VARIANT_ID. */
export type Quantities = Record<string, Record<string, number>>;

export interface Configuration {
  quantities: Quantities;
  /** Active (selected) variant per product. Missing entries fall back to the first variant. */
  activeVariants: Record<string, string>;
  planId: string | null;
  openStepId: string | null;
}

export interface Catalog {
  version: number;
  currency: string;
  locale: string;
  steps: Step[];
  categories: Category[];
  products: Product[];
  plans: Plan[];
  shipping: { label: string; priceCents: Cents; compareAtCents?: Cents };
  financing: { months: number };
  guarantee: { image: string; imageAlt: string; title: string; body: string };
  defaultConfiguration: Configuration;
}
