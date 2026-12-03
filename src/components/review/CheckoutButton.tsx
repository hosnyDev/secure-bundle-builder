import { useRef } from 'react';
import { formatCents } from '../../lib/money';
import type { Cents } from '../../types/catalog';

/** Checkout has nowhere to go in this prototype, so it opens a confirmation dialog. */
export function CheckoutButton({ totalCents, disabled }: { totalCents: Cents; disabled: boolean }) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  return (
    <>
      <button
        type="button"
        disabled={disabled}
        onClick={() => dialogRef.current?.showModal()}
        className="h-12 w-full rounded-[4px] bg-brand px-4 text-[17px] leading-[21.8px] font-bold text-white transition-colors hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-50"
      >
        Checkout
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby="checkout-title"
        aria-describedby="checkout-body"
        // Clicking the backdrop (the dialog element itself) closes it.
        onClick={(event) => event.target === dialogRef.current && dialogRef.current?.close()}
        className="m-auto w-[min(92vw,420px)] rounded-[10px] bg-white p-0 text-ink-soft shadow-xl open:animate-fade-in"
      >
        <div className="flex flex-col gap-4 p-6">
          <h2 id="checkout-title" className="text-[22px] leading-7 font-semibold">
            Your system is ready
          </h2>
          <p id="checkout-body" className="text-sm leading-5 text-ink-soft/75">
            This is a prototype, so no order was placed. Your total today would be{' '}
            <strong className="text-brand">{formatCents(totalCents)}</strong>.
          </p>
          <form method="dialog" className="flex justify-end">
            <button
              type="submit"
              autoFocus
              className="h-10 rounded-[4px] bg-brand px-5 text-sm font-bold text-white hover:bg-brand-dark"
            >
              Got it
            </button>
          </form>
        </div>
      </dialog>
    </>
  );
}
