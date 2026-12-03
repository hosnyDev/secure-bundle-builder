import { useState } from 'react';
import { useBundle } from '../../state/bundleContext';
import type { BundleState } from '../../state/bundleReducer';
import type { SaveResult } from '../../state/persistence';

const dateFormatter = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeStyle: 'short' });

interface Status {
  tone: 'success' | 'error' | 'info';
  message: string;
  /** The message only applies while the system is unchanged since it was shown. */
  forState: BundleState;
}

const TONE_CLASS: Record<Status['tone'], string> = {
  success: 'text-success',
  error: 'text-sale',
  info: 'text-slate',
};

export function SaveForLater() {
  const { save, state, wasRestored, restoredFrom } = useBundle();
  const [status, setStatus] = useState<Status | null>(() =>
    wasRestored
      ? {
          tone: 'info',
          message: restoredFrom
            ? `Welcome back! We restored the system you saved ${dateFormatter.format(restoredFrom)}.`
            : 'Welcome back! We restored your saved system.',
          forState: state,
        }
      : null,
  );

  // The reducer returns the same object when nothing changed, so identity is enough.
  const visibleStatus = status && status.forState === state ? status : null;

  const handleSave = () => {
    const result: SaveResult = save();
    setStatus(
      result.ok
        ? {
            tone: 'success',
            message: 'Saved! Your system will be here when you come back on this device.',
            forState: state,
          }
        : { tone: 'error', message: result.error, forState: state },
    );
  };

  return (
    <div className="flex flex-col items-center">
      <button
        type="button"
        onClick={handleSave}
        className="text-xs leading-[14.4px] tracking-[-0.02px] text-muted italic underline underline-offset-2 hover:text-brand sm:text-sm sm:leading-[16.8px]"
      >
        Save my system for later
      </button>
      <p
        role="status"
        className={`mt-1.5 text-center text-xs leading-4 empty:mt-0 ${visibleStatus ? TONE_CLASS[visibleStatus.tone] : ''}`}
      >
        {visibleStatus?.message}
      </p>
    </div>
  );
}
