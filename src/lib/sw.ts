/**
 * Service worker status as a tiny external store, plus registration with
 * explicit, user-visible failure states (see AppShell banners).
 */

export type SWPhase = 'pending' | 'ready' | 'error';

let phase: SWPhase = 'pending';
const listeners = new Set<() => void>();

function setPhase(next: SWPhase): void {
  phase = next;
  for (const listener of listeners) listener();
}

export function subscribeSW(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getSWPhase(): SWPhase {
  return phase;
}

/**
 * Registers /sw.js under the app's base path. Called after mount in
 * production only — a service worker caching the dev server causes stale
 * HMR headaches.
 */
export function registerServiceWorker(base: string): void {
  if (typeof window === 'undefined') return;
  if (!('serviceWorker' in navigator)) return;

  const register = () => {
    navigator.serviceWorker
      .register(`${base}/sw.js`, { scope: `${base}/` })
      .then(() => setPhase('ready'))
      .catch((err) => {
        console.warn('[IronLog] Service worker registration failed — offline mode unavailable.', err);
        setPhase('error');
      });
  };

  // Hydration usually finishes after the window load event, so register
  // immediately if the page is already fully loaded.
  if (document.readyState === 'complete') {
    register();
  } else {
    // After load, so first paint never competes with the SW install fetches.
    window.addEventListener('load', register, { once: true });
  }
}
