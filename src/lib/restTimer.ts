import { safeVibrate } from './haptics';

/**
 * Rest timer as a module-level store (useSyncExternalStore on the React side).
 * Module scope (not React state) means the countdown survives navigation
 * between the dashboard and the workout screen.
 */

export type RestStatus = 'idle' | 'running' | 'ended';

export interface RestTimerState {
  status: RestStatus;
  remainingMs: number;
  durationMs: number;
}

const TICK_MS = 250;
const ENDED_LINGER_MS = 2200;

let state: RestTimerState = { status: 'idle', remainingMs: 0, durationMs: 0 };
const listeners = new Set<() => void>();
let ticker: ReturnType<typeof setInterval> | null = null;
let linger: ReturnType<typeof setTimeout> | null = null;

function emit(): void {
  for (const listener of listeners) listener();
}

function setState(next: RestTimerState): void {
  state = next;
  emit();
}

function clearTimers(): void {
  if (ticker) {
    clearInterval(ticker);
    ticker = null;
  }
  if (linger) {
    clearTimeout(linger);
    linger = null;
  }
}

export function subscribeRestTimer(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getRestTimer(): RestTimerState {
  return state;
}

export function startRest(seconds: number): void {
  if (!Number.isFinite(seconds) || seconds <= 0) return;
  clearTimers();
  const durationMs = Math.round(seconds * 1000);
  setState({ status: 'running', remainingMs: durationMs, durationMs });
  ticker = setInterval(tick, TICK_MS);
}

function tick(): void {
  const remainingMs = Math.max(0, state.remainingMs - TICK_MS);
  if (remainingMs > 0) {
    setState({ ...state, remainingMs });
    return;
  }
  // Time's up: haptic-style cue (vibration where supported) + a "GO" pulse
  // rendered by the UI, then auto-dismiss.
  clearTimers();
  safeVibrate([90, 70, 90]);
  setState({ status: 'ended', remainingMs: 0, durationMs: state.durationMs });
  linger = setTimeout(
    () => setState({ status: 'idle', remainingMs: 0, durationMs: 0 }),
    ENDED_LINGER_MS,
  );
}

export function addRestSeconds(seconds: number): void {
  if (state.status !== 'running') return;
  const remainingMs = state.remainingMs + seconds * 1000;
  setState({ ...state, remainingMs, durationMs: Math.max(state.durationMs, remainingMs) });
}

export function stopRest(): void {
  clearTimers();
  setState({ status: 'idle', remainingMs: 0, durationMs: 0 });
}
