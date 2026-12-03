import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import { catalog } from './test/fixtures';

function mockCatalogApi() {
  vi.spyOn(globalThis, 'fetch').mockImplementation(async () =>
    Response.json(structuredClone(catalog)),
  );
}

async function renderApp() {
  const user = userEvent.setup();
  const view = render(<App />);
  const review = await screen.findByRole('complementary', { name: 'Your security system' });
  const card = (title: string) => screen.getByRole('article', { name: title });
  return { user, view, review, card };
}

/** The review line for a given product (and colour) – identified by its quantity group. */
function reviewQuantity(review: HTMLElement, itemLabel: string) {
  return within(review).queryByRole('group', { name: `Quantity of ${itemLabel}` });
}

/** Accordion header buttons are named "Step N of 4 <title> …". */
function stepHeader(title: string) {
  return screen.getByRole('button', { name: new RegExp(`^step \\d of \\d ${title}`, 'i') });
}

function displayedQuantity(group: HTMLElement | null) {
  return group?.querySelector('[aria-atomic]')?.textContent?.replace('Quantity: ', '');
}

beforeEach(() => {
  mockCatalogApi();
  // jsdom doesn't implement these.
  Element.prototype.scrollIntoView = vi.fn();
  window.matchMedia = vi.fn().mockReturnValue({ matches: true }) as typeof window.matchMedia;
});

describe('bundle builder', () => {
  it('loads looking like the design', async () => {
    const { review } = await renderApp();

    const cameras = stepHeader('choose your cameras');
    expect(cameras).toHaveAttribute('aria-expanded', 'true');
    expect(cameras).toHaveTextContent('2 selected');
    expect(stepHeader('choose your plan')).toHaveAttribute('aria-expanded', 'false');

    for (const heading of ['Cameras', 'Sensors', 'Accessories', 'Plan']) {
      expect(within(review).getByRole('heading', { name: new RegExp(heading) })).toBeVisible();
    }
    expect(within(review).getByText('Wyze Sense Hub (Required)')).toBeVisible();
    expect(review).toHaveTextContent('$209.87');
    expect(review).toHaveTextContent('Congrats! You’re saving $50.92');
  });

  it('keeps card and review steppers in sync and recalculates the total', async () => {
    const { user, review, card } = await renderApp();
    const camCard = card('Wyze Cam v4');

    await user.click(within(camCard).getByRole('button', { name: 'Add one Wyze Cam v4, White' }));
    expect(displayedQuantity(reviewQuantity(review, 'Wyze Cam v4, White'))).toBe('2');
    expect(review).toHaveTextContent('$237.85');

    await user.click(within(review).getByRole('button', { name: 'Remove one Wyze Cam v4, White' }));
    await user.click(within(review).getByRole('button', { name: 'Remove one Wyze Cam v4, White' }));
    // Gone from the review panel, back to 0 on the card, and the counter drops.
    expect(reviewQuantity(review, 'Wyze Cam v4, White')).toBeNull();
    expect(
      displayedQuantity(within(camCard).getByRole('group', { name: /quantity of wyze cam v4/i })),
    ).toBe('0');
    expect(stepHeader('choose your cameras')).toHaveTextContent('1 selected');
    expect(review).toHaveTextContent('$181.89');
  });

  it('tracks each colour separately', async () => {
    const { user, review, card } = await renderApp();
    const camCard = card('Wyze Cam v4');

    // Add 2 Grey, then switch to Black: the stepper reads Black's count (0)...
    await user.click(within(camCard).getByRole('radio', { name: 'Grey' }));
    const addGrey = within(camCard).getByRole('button', { name: 'Add one Wyze Cam v4, Grey' });
    await user.click(addGrey);
    await user.click(addGrey);
    await user.click(within(camCard).getByRole('radio', { name: 'Black' }));
    expect(
      displayedQuantity(
        within(camCard).getByRole('group', { name: 'Quantity of Wyze Cam v4, Black' }),
      ),
    ).toBe('0');

    // ...while Grey ×2 and the seeded White ×1 stay in the review panel as separate lines.
    expect(displayedQuantity(reviewQuantity(review, 'Wyze Cam v4, Grey'))).toBe('2');
    expect(displayedQuantity(reviewQuantity(review, 'Wyze Cam v4, White'))).toBe('1');
    expect(reviewQuantity(review, 'Wyze Cam v4, Black')).toBeNull();
    // Still one distinct product.
    expect(stepHeader('choose your cameras')).toHaveTextContent('2 selected');
  });

  it('shows no colour selector for products without colours', async () => {
    const { card } = await renderApp();
    expect(within(card('Wyze Duo Cam Doorbell')).queryByRole('radio')).toBeNull();
    expect(within(card('Wyze Cam Pan v3')).getAllByRole('radio')).toHaveLength(2);
  });

  it('walks through the steps with the Next buttons', async () => {
    const { user } = await renderApp();
    await user.click(screen.getByRole('button', { name: 'Next: Choose your plan' }));

    const plan = stepHeader('choose your plan');
    expect(plan).toHaveAttribute('aria-expanded', 'true');
    expect(plan).toHaveFocus();
    expect(stepHeader('choose your cameras')).toHaveAttribute('aria-expanded', 'false');

    // Choosing another plan updates the review panel.
    await user.click(screen.getByRole('radio', { name: /cam plus/i }));
    expect(screen.getByRole('complementary')).toHaveTextContent('$2.99/mo');

    await user.click(plan);
    expect(plan).toHaveAttribute('aria-expanded', 'false');
  });

  it('restores a saved system exactly after a reload', async () => {
    const { user, view, card } = await renderApp();
    const camCard = card('Wyze Cam v4');
    await user.click(within(camCard).getByRole('radio', { name: 'Black' }));
    await user.click(within(camCard).getByRole('button', { name: 'Add one Wyze Cam v4, Black' }));
    await user.click(stepHeader('choose your sensors'));
    await user.click(screen.getByRole('button', { name: 'Save my system for later' }));
    expect(screen.getByRole('status')).toHaveTextContent(/saved!/i);

    // "Leave" without saving the next change, then come back.
    await user.click(within(camCard).getByRole('button', { name: 'Add one Wyze Cam v4, Black' }));
    view.unmount();
    const { review, card: cardAgain } = await renderApp();

    expect(stepHeader('choose your sensors')).toHaveAttribute('aria-expanded', 'true');
    expect(within(cardAgain('Wyze Cam v4')).getByRole('radio', { name: 'Black' })).toBeChecked();
    expect(displayedQuantity(reviewQuantity(review, 'Wyze Cam v4, Black'))).toBe('1');
    expect(review).toHaveTextContent(/welcome back/i);
  });

  it('shows an error with a retry when the catalog fails to load', async () => {
    vi.mocked(fetch).mockResolvedValueOnce(new Response('nope', { status: 500 }));
    const user = userEvent.setup();
    render(<App />);
    expect(await screen.findByRole('alert')).toHaveTextContent(/couldn’t load/i);
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('complementary')).toBeVisible();
  });
});
