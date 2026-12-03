import { cn } from '../../lib/cn';
import type { ReviewLine } from '../../state/selectors';
import { quantityBounds } from '../../state/catalogIndex';
import { Price } from '../ui/Price';
import { QuantityStepper } from '../ui/QuantityStepper';

/** Shared typography for review rows (phone / tablet / desktop sizes from Figma). */
export const reviewNameClass =
  'text-xs leading-4 font-medium tracking-[0.06px] text-ink sm:text-lg sm:leading-5 sm:tracking-[0.09px] xl:text-sm xl:leading-4 xl:tracking-[0.07px]';

export const reviewPriceClass =
  'shrink-0 flex-col items-end text-right text-xs leading-4 tracking-[0.06px] sm:flex-row sm:items-baseline sm:gap-2.5 sm:text-base sm:tracking-[0.08px] xl:flex-col xl:items-end xl:gap-0 xl:text-sm xl:tracking-[0.07px]';

export const reviewCompareClass = 'font-medium text-slate';
export const reviewActivePriceClass = 'font-semibold text-brand';

interface ReviewLineItemProps {
  line: ReviewLine;
  onQuantityChange: (line: ReviewLine, quantity: number) => void;
}

export function ReviewLineItem({ line, onQuantityChange }: ReviewLineItemProps) {
  const { min, max } = quantityBounds(line.product);
  const itemLabel = line.variant ? `${line.product.title}, ${line.variant.label}` : line.title;

  return (
    <li data-line-key={line.key} className="flex items-center gap-4">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <img
          src={line.image}
          alt=""
          width={41}
          height={41}
          loading="lazy"
          className="size-[41px] shrink-0 rounded-[5px] bg-white object-contain"
        />
        <p className={cn('min-w-0 flex-1', reviewNameClass)}>
          {line.title}
          {line.variantLabel && ' '}
          {line.variantLabel && (
            <span className="block text-xs leading-4 font-normal text-slate">
              {line.variantLabel}
            </span>
          )}
        </p>
        <QuantityStepper
          appearance="review"
          value={line.quantity}
          min={min}
          max={max}
          itemLabel={itemLabel}
          onChange={(next: number) => onQuantityChange(line, next)}
        />
      </div>
      <Price
        priceCents={line.lineCents}
        compareAtCents={line.lineCompareAtCents}
        className={reviewPriceClass}
        compareClassName={reviewCompareClass}
        priceClassName={reviewActivePriceClass}
      />
    </li>
  );
}
