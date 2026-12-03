import { type FocusEvent, useState } from 'react';
import { cn } from '../../lib/cn';
import { MinusIcon, PlusIcon } from './icons';

interface QuantityStepperProps {
  value: number;
  min: number;
  max: number;
  onChange: (next: number) => void;
  /** What is being counted, e.g. "Wyze Cam v4, White". Used in accessible labels. */
  itemLabel: string;
  /** "card" is the product-card style, "review" the compact review-panel style. */
  appearance: 'card' | 'review';
  className?: string;
}

/**
 * Minus / value / plus control. Limits use aria-disabled rather than `disabled` so
 * the button keeps focus when it hits its limit (a disabled button would drop focus).
 */
export function QuantityStepper({
  value,
  min,
  max,
  onChange,
  itemLabel,
  appearance,
  className,
}: QuantityStepperProps) {
  // Only the stepper being operated announces its value; the same quantity is often
  // shown by a second stepper (card + review line) and both would otherwise speak.
  const [hasFocus, setHasFocus] = useState(false);
  const canDecrease = value > min;
  const canIncrease = value < max;
  const isCard = appearance === 'card';

  const buttonClass = (enabled: boolean) =>
    cn(
      // The visible button is 20px; the ::before expands the hit area to 36px.
      'relative grid size-5 shrink-0 place-items-center rounded-[4px] transition-colors',
      'before:absolute before:-inset-2 before:content-[""]',
      isCard
        ? enabled
          ? 'bg-stepper text-stepper-icon hover:bg-[#e2e8ee]'
          : 'cursor-not-allowed bg-white text-line ring-2 ring-stepper-border ring-inset'
        : enabled
          ? 'bg-white text-price hover:bg-stepper'
          : 'cursor-not-allowed bg-stepper-disabled text-price ring-1 ring-line ring-inset',
    );

  return (
    <div
      role="group"
      aria-label={`Quantity of ${itemLabel}`}
      onFocus={() => setHasFocus(true)}
      onBlur={(event: FocusEvent<HTMLDivElement>) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setHasFocus(false);
      }}
      className={cn(
        'inline-flex shrink-0 items-center',
        isCard ? 'gap-2.5 py-1' : 'w-[72px] justify-between py-1',
        className,
      )}
    >
      <button
        type="button"
        className={buttonClass(canDecrease)}
        aria-label={`Remove one ${itemLabel}`}
        aria-disabled={!canDecrease}
        onClick={() => canDecrease && onChange(value - 1)}
      >
        <MinusIcon className="h-2.5 w-2" />
      </button>
      <span
        aria-live={hasFocus ? 'polite' : 'off'}
        aria-atomic="true"
        className={cn(
          'min-w-[11px] text-center text-ink tabular',
          isCard ? 'text-base leading-5 font-medium' : 'text-sm leading-4 font-semibold',
        )}
      >
        <span className="sr-only">Quantity: </span>
        {value}
      </span>
      <button
        type="button"
        className={buttonClass(canIncrease)}
        aria-label={`Add one ${itemLabel}`}
        aria-disabled={!canIncrease}
        onClick={() => canIncrease && onChange(value + 1)}
      >
        <PlusIcon className="size-2" />
      </button>
    </div>
  );
}
