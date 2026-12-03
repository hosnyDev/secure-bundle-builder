import type { Plan, PlanStep } from '../../types/catalog';
import { cn } from '../../lib/cn';
import { useBundle } from '../../state/bundleContext';
import { PlanShieldIcon } from '../ui/icons';
import { Price } from '../ui/Price';

export function PlanName({ plan, className }: { plan: Plan; className?: string }) {
  return (
    <span className={cn('font-bold text-black', className)}>
      {plan.brand} <span className="text-brand">{plan.tier}</span>
    </span>
  );
}

const optionClass = (isSelected: boolean) =>
  cn(
    'flex h-full cursor-pointer gap-3 rounded-[10px] bg-white p-[15px] transition-shadow',
    'has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-brand',
    isSelected
      ? 'ring-2 ring-brand/70 ring-inset'
      : 'hover:ring-1 hover:ring-line hover:ring-inset',
  );

/** Single choice between monitoring plans, rendered as radio cards. */
export function PlanOptions({ step }: { step: PlanStep }) {
  const { state, index, selectPlan } = useBundle();
  const plans = step.planIds
    .map((planId: string) => index.plansById.get(planId))
    .filter((plan: Plan | undefined): plan is Plan => Boolean(plan));
  const groupName = `plan-${step.id}`;

  return (
    <fieldset className="w-full">
      <legend className="sr-only">{step.title}</legend>
      <ul className="grid w-full gap-[15px] sm:grid-cols-2">
        {plans.map((plan: Plan) => {
          const isSelected = state.planId === plan.id;
          return (
            <li key={plan.id}>
              <label className={optionClass(isSelected)}>
                <input
                  type="radio"
                  className="sr-only"
                  name={groupName}
                  value={plan.id}
                  checked={isSelected}
                  onChange={() => selectPlan(plan.id)}
                />
                <PlanShieldIcon className="h-[29px] w-6 shrink-0" />
                <span className="flex min-w-0 flex-1 flex-col gap-2">
                  <span className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                    <PlanName plan={plan} className="text-lg leading-5 tracking-[-0.03px]" />
                    <Price
                      priceCents={plan.priceCents}
                      compareAtCents={plan.compareAtCents}
                      suffix="/mo"
                      className="items-baseline gap-1.5 text-sm leading-4"
                      compareClassName="font-medium text-slate"
                      priceClassName="font-semibold text-brand"
                    />
                  </span>
                  <span className="text-xs leading-[15.6px] font-medium tracking-[0.6px] text-ink-soft/75 sm:text-sm sm:leading-[18.2px] xl:text-xs xl:leading-[15.6px]">
                    {plan.description}
                  </span>
                </span>
              </label>
            </li>
          );
        })}
        {step.noPlanLabel && (
          <li className="sm:col-span-2">
            <label className={cn(optionClass(state.planId === null), 'items-center py-3')}>
              <input
                type="radio"
                className="sr-only"
                name={groupName}
                value=""
                checked={state.planId === null}
                onChange={() => selectPlan(null)}
              />
              <span className="text-sm leading-4 font-medium text-ink-soft">
                {step.noPlanLabel}
              </span>
            </label>
          </li>
        )}
      </ul>
    </fieldset>
  );
}
