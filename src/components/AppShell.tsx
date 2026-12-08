'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import { useWorkouts } from '@/state/WorkoutProvider';
import { basePath } from '@/lib/basePath';
import { getSWPhase, registerServiceWorker, subscribeSW } from '@/lib/sw';
import { BottomNav } from './BottomNav';
import { RestTimerBar } from './RestTimerBar';
import { CloseIcon } from './icons';
import { Pressable } from './Pressable';

/**
 * App chrome: fixed bottom stack (rest timer + nav), storage / service worker
 * error banners, and the phone-width content column. Every failure mode of
 * the persistence layer surfaces here as a visible, dismissible state.
 */
export function AppShell({ children }: { children: React.ReactNode }) {
  const { status, storageError, actionError, refresh, dismissActionError } = useWorkouts();
  // Third arg = server snapshot: SW status prerenders as "pending".
  const swPhase = useSyncExternalStore(subscribeSW, getSWPhase, getSWPhase);
  const [swDismissed, setSwDismissed] = useState(false);

  // Production only: in dev the SW would cache the HMR bundle and cause
  // stale-code ghosts that are miserable to debug.
  useEffect(() => {
    if (process.env.NODE_ENV === 'production') {
      registerServiceWorker(basePath());
    }
  }, []);

  // Action errors (a failed save, a validation error) auto-clear.
  useEffect(() => {
    if (!actionError) return;
    const id = setTimeout(() => dismissActionError(), 5000);
    return () => clearTimeout(id);
  }, [actionError, dismissActionError]);

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col">
      <main className="flex-1 px-4 pb-36 pt-safe">
        {status === 'error' && storageError && (
          <section
            role="alert"
            className="mb-4 rounded-2xl border border-ember/50 bg-ember/10 p-4"
          >
            <h2 className="text-sm font-bold text-ember">Can&apos;t reach local storage</h2>
            <p className="mt-1 text-sm leading-relaxed text-content-dim">{storageError}</p>
            <Pressable
              onClick={() => void refresh()}
              className="mt-3 h-11 rounded-xl bg-ember/20 px-4 text-sm font-bold text-ember"
            >
              Try again
            </Pressable>
          </section>
        )}

        {swPhase === 'error' && !swDismissed && (
          <section
            role="status"
            className="mb-4 flex items-start gap-3 rounded-2xl border border-line bg-surface p-3"
          >
            <p className="flex-1 text-xs leading-relaxed text-content-dim">
              Offline mode couldn&apos;t be enabled. IronLog still works, but it needs a
              connection until this is fixed.
            </p>
            <button
              type="button"
              onClick={() => setSwDismissed(true)}
              aria-label="Dismiss offline warning"
              className="p-1.5 text-content-faint"
            >
              <CloseIcon width={14} height={14} />
            </button>
          </section>
        )}

        {actionError && (
          <section
            role="alert"
            className="mb-4 flex items-start gap-3 rounded-2xl border border-ember/40 bg-ember/10 p-3"
          >
            <p className="flex-1 text-xs leading-relaxed text-content">{actionError}</p>
            <button
              type="button"
              onClick={dismissActionError}
              aria-label="Dismiss"
              className="p-1.5 text-content-faint"
            >
              <CloseIcon width={14} height={14} />
            </button>
          </section>
        )}

        {children}
      </main>

      <div className="fixed inset-x-0 bottom-0 z-40">
        <div className="mx-auto w-full max-w-md">
          <RestTimerBar />
          <BottomNav />
        </div>
      </div>
    </div>
  );
}
