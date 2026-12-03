import { describe, expect, it } from 'vitest';
import { catalog } from '../test/fixtures';
import { type BundleAction, type BundleState, createBundleReducer } from './bundleReducer';
import { buildCatalogIndex } from './catalogIndex';
import { sanitizeConfiguration } from './persistence';
import {
  activeVariantId,
  productTotalQuantity,
  quantityOf,
  reviewGroups,
  stepSelectedCount,
  totals,
} from './selectors';

const index = buildCatalogIndex(catalog);
const reducer = createBundleReducer(index);
const initial = () => sanitizeConfiguration(catalog.defaultConfiguration, index);
const run = (...actions: BundleAction[]) => actions.reduce(reducer, initial());
const product = (id: string) => {
  const found = index.productsById.get(id);
  if (!found) throw new Error(`Unknown product ${id}`);
  return found;
};
const step = (id: string) => {
  const found = index.stepsById.get(id);
  if (!found) throw new Error(`Unknown step ${id}`);
  return found;
};
const lineKeys = (state: BundleState) =>
  reviewGroups(state, index).flatMap((group) => group.lines.map((line) => line.key));

describe('seeded state', () => {
  it('matches the design: two cameras, sensors, hub, microSD and the Cam Unlimited plan', () => {
    const state = initial();
    expect(lineKeys(state)).toEqual([
      'wyze-cam-v4:white',
      'wyze-cam-pan-v3:white',
      'wyze-sense-motion-sensor:default',
      'wyze-sense-hub:default',
      'wyze-microsd-256gb:default',
    ]);
    expect(state.planId).toBe('cam-unlimited');
    expect(state.openStepId).toBe('cameras');
  });

  it('computes totals in cents from unit prices', () => {
    expect(totals(initial(), index)).toEqual({
      totalCents: 20987,
      compareAtTotalCents: 26079,
      savingsCents: 5092,
      perMonthCents: 1749,
    });
  });

  it('counts distinct selected products per step', () => {
    const state = initial();
    expect(stepSelectedCount(state, step('cameras'), index)).toBe(2);
    expect(stepSelectedCount(state, step('plan'), index)).toBe(1);
    expect(stepSelectedCount(state, step('sensors'), index)).toBe(2);
    expect(stepSelectedCount(state, step('protection'), index)).toBe(1);
  });
});

describe('variants', () => {
  const cam = 'wyze-cam-v4';

  it('tracks each colour separately and binds the card to the active colour', () => {
    const state = run(
      { type: 'selectVariant', productId: cam, variantId: 'grey' },
      { type: 'setQuantity', productId: cam, variantId: 'grey', quantity: 2 },
      { type: 'selectVariant', productId: cam, variantId: 'black' },
    );

    // The card now shows Black, which has none...
    expect(activeVariantId(state, product(cam))).toBe('black');
    expect(quantityOf(state, cam, 'black')).toBe(0);
    // ...while Grey (and the seeded White) are untouched and still in the review panel.
    expect(quantityOf(state, cam, 'grey')).toBe(2);
    expect(lineKeys(state)).toContain(`${cam}:grey`);
    expect(lineKeys(state)).toContain(`${cam}:white`);
    expect(productTotalQuantity(state, product(cam))).toBe(3);
  });

  it('labels review lines with the colour only when several colours are listed', () => {
    const single = reviewGroups(initial(), index)[0].lines[0];
    expect(single.variantLabel).toBeUndefined();

    const state = run({ type: 'setQuantity', productId: cam, variantId: 'black', quantity: 1 });
    const camLines = reviewGroups(state, index)[0].lines.filter((line) => line.product.id === cam);
    expect(camLines.map((line) => line.variantLabel)).toEqual(['White', 'Black']);
  });

  it('still counts a product once in "N selected", however many colours are chosen', () => {
    const state = run({ type: 'setQuantity', productId: cam, variantId: 'black', quantity: 3 });
    expect(stepSelectedCount(state, step('cameras'), index)).toBe(2);

    const withFloodlight = reducer(state, {
      type: 'setQuantity',
      productId: 'wyze-cam-floodlight-v2',
      variantId: 'white',
      quantity: 1,
    });
    expect(stepSelectedCount(withFloodlight, step('cameras'), index)).toBe(3);
  });

  it('removes a line when its quantity reaches zero', () => {
    const state = run({ type: 'setQuantity', productId: cam, variantId: 'white', quantity: 0 });
    expect(lineKeys(state)).not.toContain(`${cam}:white`);
    expect(stepSelectedCount(state, step('cameras'), index)).toBe(1);
  });

  it('ignores unknown variants and products without colours receiving one', () => {
    const state = initial();
    expect(
      reducer(state, { type: 'setQuantity', productId: cam, variantId: 'red', quantity: 1 }),
    ).toBe(state);
    expect(
      reducer(state, {
        type: 'setQuantity',
        productId: 'wyze-duo-cam-doorbell',
        variantId: 'white',
        quantity: 1,
      }),
    ).toBe(state);
    expect(reducer(state, { type: 'selectVariant', productId: cam, variantId: 'red' })).toBe(state);
  });
});

describe('quantities', () => {
  it('clamps to each product’s bounds', () => {
    const hub = 'wyze-sense-hub';
    expect(
      quantityOf(
        run({ type: 'setQuantity', productId: hub, variantId: 'default', quantity: 0 }),
        hub,
        'default',
      ),
    ).toBe(1);
    const doorbell = 'wyze-duo-cam-doorbell';
    expect(
      quantityOf(
        run({ type: 'setQuantity', productId: doorbell, variantId: 'default', quantity: 99 }),
        doorbell,
        'default',
      ),
    ).toBe(10);
    expect(
      quantityOf(
        run({ type: 'setQuantity', productId: doorbell, variantId: 'default', quantity: -4 }),
        doorbell,
        'default',
      ),
    ).toBe(0);
  });

  it('recalculates totals as quantities change', () => {
    const state = run({
      type: 'setQuantity',
      productId: 'wyze-duo-cam-doorbell',
      variantId: 'default',
      quantity: 2,
    });
    expect(totals(state, index).totalCents).toBe(20987 + 2 * 6998);
    // The doorbell has no compare-at price, so savings are unchanged.
    expect(totals(state, index).savingsCents).toBe(5092);
  });

  it('drops the plan from the totals when no plan is chosen', () => {
    const state = run({ type: 'selectPlan', planId: null });
    expect(totals(state, index).totalCents).toBe(20987 - 999);
    expect(stepSelectedCount(state, step('plan'), index)).toBe(0);
  });
});

describe('accordion', () => {
  it('keeps a single step open and lets the open step collapse', () => {
    expect(run({ type: 'toggleStep', stepId: 'plan' }).openStepId).toBe('plan');
    expect(run({ type: 'toggleStep', stepId: 'cameras' }).openStepId).toBeNull();
    expect(run({ type: 'openStep', stepId: 'sensors' }).openStepId).toBe('sensors');
    expect(run({ type: 'openStep', stepId: 'nope' }).openStepId).toBe('cameras');
  });
});
