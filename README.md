# Secure Bundle Builder

A React prototype of a multi-step security bundle builder. The left side is a 4-step accordion for choosing cameras, a plan, sensors and extra protection. The right side is a live review panel with totals, checkout and "Save my system for later".

Built with React 19, TypeScript, Vite and Tailwind CSS v4. A tiny zero-dependency Node API serves the product catalog.

**Live demo: https://secure-bundle-builder-flame.vercel.app**

https://github.com/user-attachments/assets/3a706ad9-d10e-4556-80b2-563e4e240e57

## Quick start

Requires **Node 22.22+** (or 24.15+). There's an `.nvmrc`, so `nvm use` picks the right version.

```bash
npm install
npm run dev
```

- `npm run dev` starts the API on http://localhost:3001 and Vite on **http://localhost:5173**. Vite proxies `/api` to the API.
- To run the production build from a single process, run `npm run build && npm start`, then open **http://localhost:3001**.

| Script                            | What it does                                                                  |
| --------------------------------- | ----------------------------------------------------------------------------- |
| `npm run dev`                     | API + Vite dev server (with HMR)                                              |
| `npm run build`                   | Type-check and build to `dist/`                                               |
| `npm start`                       | Serve `dist/` and the API from `server/index.js` (port `$PORT`, default 3001) |
| `npm test`                        | Unit and integration tests (Vitest + Testing Library)                         |
| `npm run lint` / `typecheck`      | ESLint / TypeScript                                                           |
| `npm run format` / `format:check` | Prettier (with the Tailwind class-sorting plugin)                             |

**Deploying to Vercel:** import the repository and `vercel.json` handles the rest. Vercel doesn't run a long-running Node server, so `scripts/build-vercel.js` packages `dist/` as static files and bundles the same API handler (`server/app.js`) into a serverless function that answers `/api/*`.

## Project structure

```
server/
  app.js                Request handler: GET /api/catalog (+ static dist/ with serveStatic), node:http only
  index.js              Runs the handler as a Node server (npm run dev / npm start)
  vercel.js             Runs the same handler as a Vercel function (see scripts/build-vercel.js)
  data/catalog.json     The single source of truth: steps, products, variants, plans, prices, seed state
src/
  types/catalog.ts      Catalog and configuration types
  api/, hooks/          fetchCatalog + useCatalog (loading / error / retry)
  state/
    catalogIndex.ts     Lookup maps, quantity bounds
    bundleReducer.ts    Pure reducer: setQuantity, selectVariant, selectPlan, toggleStep, openStep
    selectors.ts        Derived data: active variant, "N selected", review lines, totals
    persistence.ts      Save / load / validate the system in localStorage
    BundleProvider.tsx  Context provider wiring it together
  components/
    builder/            Accordion, product card, variant chips, plan options
    review/             Review panel, line items, checkout dialog, save for later
    ui/                 Quantity stepper, price, icons (SVGs exported from Figma)
docs/design/            Frames exported from the Figma file (and the original low-res screenshots)
public/images/          Product photos and colour swatches exported from Figma (WebP)
```

## How it works

**Data-driven.** Everything on screen is rendered from `catalog.json`: steps and their order, products, variants, badges, prices, plans, shipping, financing term and the initial state. The frontend fetches it from `/api/catalog`, with loading and error/retry states. Money is stored as **integer cents** and formatted with `Intl.NumberFormat`.

**State model.** One reducer holds the whole configuration:

```ts
{
  quantities: { [productId]: { [variantId]: number } }, // "default" for products without colours
  activeVariants: { [productId]: variantId },           // which colour each card is showing
  planId: string | null,
  openStepId: string | null,
}
```

Everything else is derived by pure selectors: the card's stepper value, the "N selected" counter, review lines and totals. The card and the review panel read the same numbers, so they can't drift out of sync.

**Variants.** Each colour has its own count. The card's stepper is bound to the active colour. For example, add 2 Grey, then select Black: the stepper reads 0, while Grey ×2 stays in the review panel as its own line. Products without colours, like the doorbell, have no selector.

**Persistence.** "Save my system for later" writes a versioned payload `{ version, savedAt, catalogVersion, configuration }` to `localStorage` under `secure-bundle-builder:saved-system`.

- On load, a saved system wins over the catalog default. It restores quantities, active colours, the plan and the open step, and shows a "Welcome back" note.
- Saved data is validated against the current catalog. Unknown products, colours and plans are dropped, quantities are clamped, and required items are re-added.
- Corrupt data, or storage that is blocked or full, falls back gracefully.

**Responsive.** The Figma file has three frames, and each one drives a breakpoint range:

| Width      | Layout                                                                                                                  |
| ---------- | ----------------------------------------------------------------------------------------------------------------------- |
| ≥ 1280px   | **Desktop frame:** two columns, sticky review panel, 2-up horizontal cards                                              |
| 640–1279px | **Stacked frame:** vertical cards in a wrapping row (2/3/4 per row); the review panel below, in two columns from 1024px |
| < 640px    | **iPhone frame:** full-bleed single column, "Let's get started!" title, every step shows its count                      |

It works down to 320px without horizontal scrolling.

**Accessibility.**

- Each accordion header is an `<h2><button aria-expanded aria-controls>`. Collapsed panels are `inert`.
- The colour chips and plan cards are native radio groups, so arrow keys work.
- Stepper buttons use `aria-disabled`, not `disabled`, so they keep focus at their limit. Only the focused stepper announces its value, so the card and the review line don't speak twice.
- "Next" moves focus to the next step. Removing a review line moves focus to its neighbour.
- Motion respects `prefers-reduced-motion`.

## Decisions and tradeoffs

- **The design's prices don't reconcile, so the math wins.** The Pan v3 card shows $34.98 per unit (struck $39.98), but its review line shows $47.98 / $57.98 for 2. No single price fits both. Prices are computed from unit prices, so the Pan v3 line is 2 × $34.98 = $69.96 and the total loads as **$209.87 instead of the design's $187.89**. The savings ($50.92) and everything else match.
- **Totals follow the design's arithmetic.** The struck-through total is the sum of compare-at prices plus the plan, and free shipping isn't counted as a saving. That is how the design gets $238.81 − $187.89 = $50.92.
- **Financing** is shown as total ÷ 12 months, rounded up. The months value is set in the catalog. The design's $19.19/mo doesn't follow from $187.89 with any common term.
- **"Selected" card state** is on when _any_ colour of the product is in the system. That keeps it consistent with the "N selected" count, which counts distinct products. Unlike the design mock, the minus button is disabled at the product's minimum, not at 1.
- **Colour names in the review panel** appear only when two or more colours of the same product are listed. The seeded view stays identical to the design and lines stay distinguishable.
- **Product photos per colour:** the Figma file has full photos for every colour only for the Floodlight and the Battery Cam Pro.
  - For those two, the card photo switches with the colour.
  - For the other products, the card keeps its main photo and the review line uses the colour's chip thumbnail.
- **Steps 2–4 aren't designed in their expanded state.** They reuse the same card language:
  - Plan step: radio cards. "Cam Plus" and "Continue without a plan" are my additions so there is a real choice.
  - Sensors step: the motion sensor and the hub.
  - Extra protection step: the microSD card.
  - The Sense Hub is required (min = max = 1), which is why its steppers are disabled, matching the design's review line.
- **Font:** Gilroy and TT Norms Pro are commercial. I self-host **Figtree**, picked by rendering the design's strings in several free fonts and comparing widths with the Figma text boxes (within about 3%) and by eye.
- **Step counts:** collapsed steps show "N selected" only on phones, as in the mobile frame. The desktop frame shows only the chevron. Step 1 starts open at every size, as the brief requires, although the mobile frame shows it collapsed.
- **Single-open accordion.** "Next" opens the following step. On the last step the button becomes "Review your system" and moves focus to the review panel.
- **Explicit save, not autosave**, as the brief describes. A confirmation appears under the link and clears once the system changes again.
- **Checkout** opens a native `<dialog>` confirmation.
- **Backend:** plain `node:http`, no framework, so there's nothing to install. In development it re-reads the JSON on each request, so catalog edits show up on refresh.

## Testing

`npm test` runs 24 tests:

- **Reducer and selectors:** the seeded totals, the colour scenario, the distinct-product counter, clamping, plan changes and the single-open accordion.
- **Persistence:** round-trip, corrupt or old payloads, stale catalog data, and full storage.
- **Integration tests** (the full app with a mocked API):
  - Card and review steppers stay in sync.
  - The colour scenario.
  - Next-button navigation and focus.
  - Save, unmount and remount restores the system.
  - Catalog error and retry.

I also checked the layout against the Figma frames and the main flows in real Chrome with Playwright at 1440, 1024, 768, 390 and 320px. Those scripts aren't committed.

## Not done / next steps

- **Committed E2E and visual-regression tests.** Playwright was only used for ad-hoc checks.
- **Runtime catalog validation** is a shallow shape check. A schema validator such as zod would catch more.
- **The Sense Hub is always required.** A real rules engine would require it only when sensors are selected.
- **Single currency and locale** (USD, en-US). There's also no cross-tab sync of the saved system and no "unsaved changes" indicator.
- **"Learn More" links** go to the matching Wyze product pages. The hub and microSD card have no public page, so they have no link.
