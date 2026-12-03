import { type RefObject, useEffect, useMemo, useRef } from 'react';
import { formatCents } from '../../lib/money';
import { cn } from '../../lib/cn';
import { useBundle } from '../../state/bundleContext';
import {
  type ReviewGroup,
  type ReviewLine,
  reviewGroups,
  selectedPlan,
  totals,
} from '../../state/selectors';
import { PlanShieldIcon, TruckIcon } from '../ui/icons';
import { Price } from '../ui/Price';
import { PlanName } from '../builder/PlanOptions';
import { CheckoutButton } from './CheckoutButton';
import {
  ReviewLineItem,
  reviewActivePriceClass,
  reviewCompareClass,
  reviewNameClass,
  reviewPriceClass,
} from './ReviewLineItem';
import { SaveForLater } from './SaveForLater';

const groupClass = 'flex flex-col gap-2 border-t border-line pt-[15px]';
const groupLabelClass = 'text-xs leading-4 font-normal tracking-[0.36px] text-subtle uppercase';

interface ReviewPanelProps {
  /** The panel heading; focused when the shopper jumps to the review from the builder. */
  headingRef: RefObject<HTMLHeadingElement | null>;
}

export function ReviewPanel({ headingRef }: ReviewPanelProps) {
  const { state, index, catalog, setQuantity } = useBundle();
  const groups = useMemo(() => reviewGroups(state, index), [state, index]);
  const plan = selectedPlan(state, index);
  const summary = useMemo(() => totals(state, index), [state, index]);
  const listRef = useRef<HTMLDivElement>(null);
  const pendingFocusKey = useRef<string | null>(null);
  const isEmpty = groups.length === 0 && !plan;

  // When a line is removed with its own stepper, focus would otherwise fall back to
  // <body>. Move it to the neighbouring line (or the heading when nothing is left).
  const handleQuantityChange = (line: ReviewLine, quantity: number) => {
    if (quantity === 0) {
      const keys = Array.from(
        listRef.current?.querySelectorAll<HTMLElement>('[data-line-key]') ?? [],
      ).map((element: HTMLElement) => element.dataset.lineKey ?? '');
      const position = keys.indexOf(line.key);
      pendingFocusKey.current = keys[position + 1] ?? keys[position - 1] ?? '';
    }
    setQuantity(line.product.id, line.variantId, quantity);
  };

  useEffect(() => {
    const key = pendingFocusKey.current;
    if (key === null) return;
    pendingFocusKey.current = null;
    const target = key
      ? listRef.current?.querySelector<HTMLElement>(`[data-line-key="${CSS.escape(key)}"] button`)
      : null;
    (target ?? headingRef.current)?.focus();
  }, [groups, headingRef]);

  return (
    <aside
      aria-labelledby="review-heading"
      className="bg-panel pt-[15px] sm:rounded-[10px] xl:sticky xl:top-6 xl:max-h-[calc(100dvh-48px)] xl:overflow-y-auto"
    >
      <p className="px-[15px] text-[10px] leading-none font-medium tracking-[1.6px] text-muted uppercase sm:text-xs">
        Review
      </p>

      <div className="mt-[5px] flex flex-col gap-2.5 px-5 pt-5 pb-[31px] lg:grid lg:grid-cols-[minmax(0,552px)_minmax(0,486px)] lg:justify-center lg:gap-x-[52px] xl:flex xl:pr-[29px]">
        <div ref={listRef} className="flex flex-col gap-2.5">
          <header className="flex flex-col gap-[5px]">
            <h2
              id="review-heading"
              ref={headingRef}
              tabIndex={-1}
              className="scroll-mt-4 text-[22px] leading-[22px] font-semibold tracking-[0.6px] text-ink-soft sm:text-[28px] sm:leading-7 xl:text-[22px] xl:leading-[22px]"
            >
              Your security system
            </h2>
            <p className="text-xs leading-[15.6px] font-medium tracking-[0.6px] text-ink-soft/75 sm:text-base sm:leading-[20.8px] xl:text-sm xl:leading-[18.2px]">
              Review your personalized protection system designed to keep what matters most safe.
            </p>
          </header>

          {isEmpty && (
            <p className={cn(groupClass, 'text-sm text-slate')}>
              Your system is empty. Add cameras, a plan or sensors from the builder.
            </p>
          )}

          {groups.map((group: ReviewGroup) => (
            <section
              key={group.category.id}
              aria-labelledby={`review-group-${group.category.id}`}
              className={groupClass}
            >
              <h3 id={`review-group-${group.category.id}`} className={groupLabelClass}>
                {group.category.label}
              </h3>
              <ul className="flex flex-col gap-3">
                {group.lines.map((line: ReviewLine) => (
                  <ReviewLineItem
                    key={line.key}
                    line={line}
                    onQuantityChange={handleQuantityChange}
                  />
                ))}
              </ul>
            </section>
          ))}

          {plan && (
            <section aria-labelledby="review-group-plan" className={groupClass}>
              <h3 id="review-group-plan" className={groupLabelClass}>
                <span className="sm:hidden">Home monitoring </span>Plan
              </h3>
              <div className="flex items-start justify-between gap-4">
                <p className="flex items-center gap-[3px]">
                  <PlanShieldIcon className="h-[17px] w-[14px] shrink-0 sm:h-[31px] sm:w-[26px] xl:h-6 xl:w-5" />
                  <PlanName
                    plan={plan}
                    className="text-sm leading-[14px] tracking-[-0.03px] sm:text-xl sm:leading-5 xl:text-base xl:leading-4"
                  />
                </p>
                <Price
                  priceCents={plan.priceCents}
                  compareAtCents={plan.compareAtCents}
                  suffix="/mo"
                  className={reviewPriceClass}
                  compareClassName={reviewCompareClass}
                  priceClassName={reviewActivePriceClass}
                />
              </div>
            </section>
          )}

          <section aria-label="Shipping" className={groupClass}>
            <div className="flex items-center gap-4">
              <p className="flex min-w-0 flex-1 items-center gap-3">
                <span className="grid size-[41px] shrink-0 place-items-center rounded-[5px] bg-white">
                  <TruckIcon className="size-[29px] text-success" />
                </span>
                <span className={cn('min-w-0 flex-1', reviewNameClass)}>
                  {catalog.shipping.label}
                </span>
              </p>
              <Price
                priceCents={catalog.shipping.priceCents}
                compareAtCents={catalog.shipping.compareAtCents}
                className={reviewPriceClass}
                compareClassName={reviewCompareClass}
                priceClassName={reviewActivePriceClass}
              />
            </div>
          </section>
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex flex-col gap-1">
            <div
              className={cn(
                'grid items-center gap-2',
                'grid-cols-[78px_1fr] [grid-template-areas:"badge_pill""badge_total"]',
                'sm:grid-cols-[auto_1fr] sm:gap-x-[25px] sm:gap-y-4 sm:[grid-template-areas:"badge_guarantee""pill_total"]',
                'xl:grid-cols-[78px_1fr] xl:gap-2 xl:[grid-template-areas:"badge_pill""badge_total"]',
              )}
            >
              <img
                src={catalog.guarantee.image}
                alt={catalog.guarantee.imageAlt}
                width={78}
                height={78}
                loading="lazy"
                className="size-[78px] [grid-area:badge] sm:size-[131px] xl:size-[78px]"
              />
              <div className="hidden text-lg leading-[19.8px] tracking-[0.6px] text-ink-soft [grid-area:guarantee] sm:block xl:hidden">
                <p className="font-semibold">{catalog.guarantee.title}</p>
                <p className="mt-[19.8px]">{catalog.guarantee.body}</p>
              </div>
              <p
                className={cn(
                  'rounded-[3px] bg-brand px-2 py-[3px] text-xs leading-3 font-medium tracking-[-0.6px] whitespace-nowrap text-white [grid-area:pill]',
                  'self-end justify-self-end sm:self-center sm:justify-self-start sm:py-[6px] sm:text-base sm:leading-[15px] sm:tracking-[-0.8px]',
                  'xl:self-end xl:justify-self-end xl:py-[3px] xl:text-xs xl:leading-3 xl:tracking-[-0.6px]',
                )}
              >
                as low as {formatCents(summary.perMonthCents)}/mo
              </p>
              <p
                className="flex items-baseline gap-2 self-start justify-self-end [grid-area:total] sm:self-center xl:self-start"
                aria-live="polite"
                aria-atomic="true"
              >
                <span className="sr-only">Total: </span>
                {summary.compareAtTotalCents > summary.totalCents && (
                  <s className="text-lg leading-5 font-medium tracking-[0.04px] text-slate tabular sm:text-[22px] xl:text-lg">
                    <span className="sr-only">regular price </span>
                    {formatCents(summary.compareAtTotalCents)}
                  </s>
                )}
                <span className="text-2xl leading-8 font-bold tracking-[-0.03px] text-brand tabular sm:text-[28px] xl:text-2xl">
                  {summary.compareAtTotalCents > summary.totalCents && (
                    <span className="sr-only">, now </span>
                  )}
                  {formatCents(summary.totalCents)}
                </span>
              </p>
            </div>

            <div className="flex flex-col gap-1 pt-2.5">
              {summary.savingsCents > 0 && (
                <p className="text-center text-xs leading-3 font-semibold tracking-[-0.06px] text-success sm:text-sm sm:leading-[14px] xl:text-xs xl:leading-3">
                  Congrats! You’re saving {formatCents(summary.savingsCents)} on your security
                  bundle!
                </p>
              )}
              <CheckoutButton totalCents={summary.totalCents} disabled={isEmpty} />
            </div>
          </div>

          <SaveForLater />
        </div>
      </div>
    </aside>
  );
}
