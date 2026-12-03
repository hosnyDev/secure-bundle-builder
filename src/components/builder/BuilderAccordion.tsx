import { useCallback, useRef } from 'react';
import type { Product, Step } from '../../types/catalog';
import { cn } from '../../lib/cn';
import { useBundle } from '../../state/bundleContext';
import { stepSelectedCount } from '../../state/selectors';
import { ChevronIcon, StepIcon } from '../ui/icons';
import { PlanOptions } from './PlanOptions';
import { ProductCard } from './ProductCard';

const PANEL_TRANSITION_MS = 300;

function prefersReducedMotion(): boolean {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
}

interface BuilderAccordionProps {
  /** Called by the last step's button, which leads to the review panel. */
  onReviewRequested: () => void;
}

export function BuilderAccordion({ onReviewRequested }: BuilderAccordionProps) {
  const { catalog, state, index, toggleStep, openStep } = useBundle();
  const headerRefs = useRef(new Map<string, HTMLButtonElement>());
  const steps = catalog.steps;

  const goToStep = useCallback(
    (stepId: string) => {
      openStep(stepId);
      const header = headerRefs.current.get(stepId);
      if (!header) return;
      header.focus({ preventScroll: true });
      // Wait for the previous panel to collapse so the scroll target is where it'll end up.
      const reduced = prefersReducedMotion();
      window.setTimeout(
        () => header.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' }),
        reduced ? 0 : PANEL_TRANSITION_MS,
      );
    },
    [openStep],
  );

  return (
    <div className="flex flex-col gap-[5px] sm:gap-[13px]">
      {steps.map((step: Step, position: number) => {
        const isOpen = state.openStepId === step.id;
        const count = stepSelectedCount(state, step, index);
        const nextStep = steps[position + 1];
        const headerId = `step-${step.id}-header`;
        const panelId = `step-${step.id}-panel`;

        return (
          <section
            key={step.id}
            className={cn(
              'transition-colors duration-300 motion-reduce:transition-none',
              isOpen ? 'bg-panel pt-[15px] sm:rounded-[10px]' : 'bg-transparent',
            )}
          >
            <h2>
              <button
                type="button"
                id={headerId}
                ref={(node: HTMLButtonElement | null) => {
                  if (node) headerRefs.current.set(step.id, node);
                  else headerRefs.current.delete(step.id);
                }}
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => toggleStep(step.id)}
                className="group flex w-full scroll-mt-4 flex-col gap-[5px] text-left focus-visible:outline-offset-[-2px]"
              >
                <span
                  className={cn(
                    'px-[15px] leading-none font-medium tracking-[1.6px] text-muted uppercase',
                    isOpen ? 'text-xs' : 'text-[10px] sm:text-xs xl:text-[10px]',
                  )}
                >
                  Step {position + 1} of {steps.length}
                </span>{' '}
                <span
                  className={cn(
                    'flex w-full items-center justify-between gap-2 border-t-[0.5px] border-rule px-[15px] pt-5',
                    isOpen ? 'pb-[15px]' : 'border-b-[0.5px] pb-5',
                  )}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <StepIcon
                      name={step.icon}
                      className="size-5 shrink-0 text-slate sm:size-[30px] xl:size-[26px]"
                    />
                    <span className="text-lg leading-[18px] font-semibold text-ink transition-colors group-hover:text-brand sm:text-[28px] sm:leading-7 xl:text-[22px] xl:leading-[22px]">
                      {step.title}
                    </span>
                  </span>{' '}
                  <span className="flex shrink-0 items-center gap-1 text-brand">
                    <span
                      className={cn(
                        'text-sm leading-4 font-medium whitespace-nowrap',
                        // Collapsed steps show their count on phones only (per the mobile design).
                        !isOpen && (count > 0 ? 'sm:hidden' : 'hidden'),
                      )}
                    >
                      {count} selected
                    </span>
                    <ChevronIcon direction={isOpen ? 'up' : 'down'} className="size-3" />
                  </span>
                </span>
              </button>
            </h2>

            <div
              id={panelId}
              role="region"
              aria-labelledby={headerId}
              inert={!isOpen}
              className={cn(
                'grid transition-[grid-template-rows] duration-300 ease-out motion-reduce:transition-none',
                isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]',
              )}
            >
              <div className="min-h-0 overflow-hidden">
                <div className="flex flex-col items-center gap-[15px] px-[15px] pb-5">
                  {step.kind === 'products' ? (
                    <ul className="flex w-full flex-col gap-[15px] sm:flex-row sm:flex-wrap sm:justify-center">
                      {step.productIds
                        .map((productId: string) => index.productsById.get(productId))
                        .filter((product: Product | undefined): product is Product =>
                          Boolean(product),
                        )
                        .map((product: Product) => (
                          <li
                            key={product.id}
                            className="sm:basis-[calc((100%-15px)/2)] md:basis-[calc((100%-30px)/3)] lg:basis-[calc((100%-45px)/4)] xl:basis-[calc((100%-15px)/2)]"
                          >
                            <ProductCard product={product} />
                          </li>
                        ))}
                    </ul>
                  ) : (
                    <PlanOptions step={step} />
                  )}

                  <button
                    type="button"
                    onClick={() => (nextStep ? goToStep(nextStep.id) : onReviewRequested())}
                    className="rounded-[7px] border border-brand px-6 py-[5px] text-lg leading-6 font-semibold text-brand transition-colors hover:bg-brand hover:text-white"
                  >
                    {step.nextLabel}
                  </button>
                </div>
              </div>
            </div>
          </section>
        );
      })}
    </div>
  );
}
