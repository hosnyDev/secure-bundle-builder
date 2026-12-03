import { formatCents } from '../../lib/money';
import { cn } from '../../lib/cn';
import type { Cents } from '../../types/catalog';

interface PriceProps {
  priceCents: Cents;
  compareAtCents?: Cents;
  /** Appended to both amounts, e.g. "/mo". */
  suffix?: string;
  /** Show "FREE" instead of $0.00. */
  freeLabel?: string;
  className?: string;
  compareClassName?: string;
  priceClassName?: string;
}

/**
 * A struck-through compare-at price followed by the active price. The compare price
 * is only rendered when it is higher than the active one.
 */
export function Price({
  priceCents,
  compareAtCents,
  suffix = '',
  freeLabel = 'FREE',
  className,
  compareClassName,
  priceClassName,
}: PriceProps) {
  const showCompare = compareAtCents !== undefined && compareAtCents > priceCents;
  const price = priceCents === 0 ? freeLabel : `${formatCents(priceCents)}${suffix}`;
  return (
    <span className={cn('flex', className)}>
      {showCompare && (
        <s className={cn('tabular', compareClassName)}>
          <span className="sr-only">Regular price </span>
          {formatCents(compareAtCents)}
          {suffix}
        </s>
      )}
      <span className={cn('tabular', priceClassName)}>
        {showCompare && <span className="sr-only">, now </span>}
        {price}
      </span>
    </span>
  );
}
