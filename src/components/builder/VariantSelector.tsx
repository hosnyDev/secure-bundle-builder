import type { Product, Variant } from '../../types/catalog';
import { cn } from '../../lib/cn';

interface VariantSelectorProps {
  product: Product;
  variants: Variant[];
  activeVariantId: string;
  onSelect: (variantId: string) => void;
}

/**
 * Colour chips. Native radio inputs give us arrow-key navigation and correct
 * semantics for free; the label is what's styled.
 */
export function VariantSelector({
  product,
  variants,
  activeVariantId,
  onSelect,
}: VariantSelectorProps) {
  return (
    <fieldset className="flex flex-wrap gap-1.5">
      <legend className="sr-only">Colour for {product.title}</legend>
      {variants.map((variant: Variant) => {
        const isActive = variant.id === activeVariantId;
        return (
          <label
            key={variant.id}
            className={cn(
              'flex h-[26px] cursor-pointer items-center rounded-[2px] pr-[5px] pl-[3px] select-none',
              'transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-brand',
              isActive
                ? 'bg-chip-active ring-[0.5px] ring-success ring-inset'
                : 'bg-white ring-[0.5px] ring-chip-border ring-inset hover:ring-slate',
            )}
          >
            <input
              type="radio"
              className="sr-only"
              name={`variant-${product.id}`}
              value={variant.id}
              checked={isActive}
              onChange={() => onSelect(variant.id)}
            />
            <img
              src={variant.swatch}
              alt=""
              width={22}
              height={22}
              loading="lazy"
              className="size-[22px] object-contain"
            />
            <span className="text-[10px] leading-none font-medium tracking-[0.6px] text-ink-soft">
              {variant.label}
            </span>
          </label>
        );
      })}
    </fieldset>
  );
}
