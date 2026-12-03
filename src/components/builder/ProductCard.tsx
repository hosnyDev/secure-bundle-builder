import type { Product } from '../../types/catalog';
import { cn } from '../../lib/cn';
import { useBundle } from '../../state/bundleContext';
import { findVariant, quantityBounds } from '../../state/catalogIndex';
import { activeVariantId, productTotalQuantity, quantityOf } from '../../state/selectors';
import { Price } from '../ui/Price';
import { QuantityStepper } from '../ui/QuantityStepper';
import { VariantSelector } from './VariantSelector';

/**
 * Layout: image beside text on phones and desktop (as in the main Figma frame),
 * image above text on tablet widths (as in the stacked Figma frame).
 */
export function ProductCard({ product }: { product: Product }) {
  const { state, setQuantity, selectVariant } = useBundle();

  const variantId = activeVariantId(state, product);
  const variant = findVariant(product, variantId);
  const quantity = quantityOf(state, product.id, variantId);
  const isSelected = productTotalQuantity(state, product) > 0;
  const { min, max } = quantityBounds(product);
  const itemLabel = variant ? `${product.title}, ${variant.label}` : product.title;
  const titleId = `product-${product.id}-title`;

  return (
    <article
      aria-labelledby={titleId}
      className={cn(
        'flex h-full items-center gap-[19px] rounded-[10px] bg-white p-[11px] transition-shadow',
        'sm:flex-col sm:items-stretch sm:px-[11px] sm:py-[15px]',
        'xl:flex-row xl:items-center xl:p-[11px]',
        isSelected && 'ring-2 ring-brand/70 ring-inset',
      )}
    >
      <div className="relative h-[137px] w-[101px] shrink-0 sm:h-[146px] sm:w-full xl:h-[137px] xl:w-[101px]">
        <img
          src={variant?.image ?? product.image}
          alt={itemLabel}
          width={101}
          height={137}
          loading="lazy"
          className="size-full rounded-[5px] bg-white object-cover sm:object-contain xl:object-cover"
        />
        {product.badge && (
          <span className="absolute top-0 left-0 rounded-[10px] bg-brand px-1.5 py-0.5 text-xs leading-[14.7px] font-semibold text-white">
            {product.badge}
          </span>
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-2.5 self-stretch xl:justify-center">
        <div className="flex flex-col gap-2">
          <h3
            id={titleId}
            className="text-base leading-4 font-semibold tracking-[0.6px] text-ink-soft sm:text-lg sm:leading-[18px] xl:text-base xl:leading-4"
          >
            {product.title}
          </h3>
          <p className="text-xs leading-[15.6px] font-medium tracking-[0.6px] text-ink-soft/75 sm:text-sm sm:leading-[18.2px] xl:text-xs xl:leading-[15.6px]">
            {product.description}{' '}
            {product.learnMoreUrl && (
              <a
                href={product.learnMoreUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-link underline underline-offset-2 hover:text-brand"
              >
                Learn More
                <span className="sr-only"> about {product.title} (opens in a new tab)</span>
              </a>
            )}
          </p>
        </div>

        {product.variants && product.variants.length > 0 && (
          <VariantSelector
            product={product}
            variants={product.variants}
            activeVariantId={variantId}
            onSelect={(id: string) => selectVariant(product.id, id)}
          />
        )}

        <div className="flex items-center justify-between gap-2.5 sm:mt-auto xl:mt-0">
          <QuantityStepper
            appearance="card"
            value={quantity}
            min={min}
            max={max}
            itemLabel={itemLabel}
            onChange={(next: number) => setQuantity(product.id, variantId, next)}
          />
          <Price
            priceCents={product.priceCents}
            compareAtCents={product.compareAtCents}
            className="flex-col items-end gap-[3px] text-right text-base leading-4 tracking-[0.6px] sm:flex-row sm:flex-wrap sm:justify-end xl:flex-col xl:flex-nowrap"
            compareClassName="text-sale"
            priceClassName="text-price"
          />
        </div>
      </div>
    </article>
  );
}
