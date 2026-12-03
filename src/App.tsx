import { useCallback, useRef } from 'react';
import { BuilderAccordion } from './components/builder/BuilderAccordion';
import { ReviewPanel } from './components/review/ReviewPanel';
import { useCatalog } from './hooks/useCatalog';
import { BundleProvider } from './state/BundleProvider';

function LoadingState() {
  return (
    <div
      role="status"
      className="flex flex-col gap-[13px] xl:grid xl:grid-cols-[768px_399px] xl:justify-between"
    >
      <span className="sr-only">Loading your bundle builder…</span>
      <div className="h-[520px] animate-pulse rounded-[10px] bg-panel" />
      <div className="h-[520px] animate-pulse rounded-[10px] bg-panel" />
    </div>
  );
}

function ErrorState({ onRetry }: { onRetry: () => void }) {
  return (
    <div
      role="alert"
      className="mx-4 flex flex-col items-center gap-3 rounded-[10px] bg-panel p-8 text-center"
    >
      <p className="text-lg font-semibold text-ink-soft">We couldn’t load the products.</p>
      <p className="text-sm text-ink-soft/75">Check that the API is running, then try again.</p>
      <button
        type="button"
        onClick={onRetry}
        className="rounded-[7px] border border-brand px-6 py-[5px] text-base font-semibold text-brand hover:bg-brand hover:text-white"
      >
        Try again
      </button>
    </div>
  );
}

function BundleBuilderPage() {
  const reviewHeadingRef = useRef<HTMLHeadingElement>(null);
  const focusReview = useCallback(() => {
    const heading = reviewHeadingRef.current;
    if (!heading) return;
    heading.focus({ preventScroll: true });
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    heading.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
  }, []);

  return (
    <div className="flex flex-col sm:gap-[34px] xl:grid xl:grid-cols-[768px_399px] xl:items-start xl:justify-between xl:gap-0">
      <BuilderAccordion onReviewRequested={focusReview} />
      <ReviewPanel headingRef={reviewHeadingRef} />
    </div>
  );
}

export default function App() {
  const catalogState = useCatalog();

  return (
    <main className="mx-auto max-w-[1196px] pt-[31px] pb-16 sm:px-6 sm:pt-12 xl:box-content xl:px-8 xl:pt-[49px]">
      <h1 className="mb-5 text-center text-[32px] leading-[35px] font-bold tracking-[-0.06px] text-ink-soft sm:sr-only">
        Let’s get started!
      </h1>
      {catalogState.status === 'loading' && <LoadingState />}
      {catalogState.status === 'error' && <ErrorState onRetry={catalogState.retry} />}
      {catalogState.status === 'ready' && (
        <BundleProvider catalog={catalogState.catalog}>
          <BundleBuilderPage />
        </BundleProvider>
      )}
    </main>
  );
}
