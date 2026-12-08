'use client';

import { useSyncExternalStore } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  addRestSeconds,
  getRestTimer,
  stopRest,
  subscribeRestTimer,
} from '@/lib/restTimer';
import { formatClock } from '@/lib/format';
import { Pressable } from './Pressable';

/**
 * Floating rest timer, mounted once above the bottom nav so it keeps running
 * while you move between screens. Counts down visually; when it hits zero it
 * pulses, fires the vibration pattern (where supported) and auto-dismisses.
 */
export function RestTimerBar() {
  // Third arg = server snapshot: the timer always prerenders as idle.
  const state = useSyncExternalStore(subscribeRestTimer, getRestTimer, getRestTimer);
  const reduce = useReducedMotion();

  const visible = state.status !== 'idle';
  const progress =
    state.durationMs > 0 ? Math.min(1, 1 - state.remainingMs / state.durationMs) : 0;
  const ended = state.status === 'ended';

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="rest-timer"
          initial={reduce ? { opacity: 0 } : { y: 24, opacity: 0 }}
          animate={
            ended && !reduce
              ? { y: 0, opacity: 1, scale: [1, 1.04, 1] }
              : { y: 0, opacity: 1, scale: 1 }
          }
          exit={reduce ? { opacity: 0 } : { y: 24, opacity: 0 }}
          transition={
            ended && !reduce
              ? { scale: { duration: 0.5, repeat: 2, ease: 'easeInOut' } }
              : { type: 'spring', stiffness: 380, damping: 30 }
          }
          className="px-4 pb-2"
          role="timer"
          aria-live="polite"
        >
          <div
            className={`flex items-center gap-3 rounded-2xl border px-4 py-2.5 shadow-card ${
              ended ? 'border-ember/60 bg-ember/10' : 'border-line bg-surface-raise'
            }`}
          >
            <RestRing progress={ended ? 1 : progress} ended={ended} />
            <div className="min-w-0 flex-1">
              <p
                className={`text-[10px] font-bold uppercase tracking-[0.2em] ${
                  ended ? 'text-ember' : 'text-content-dim'
                }`}
              >
                {ended ? 'Rest over' : 'Rest'}
              </p>
              <p className="tabular text-xl font-bold leading-tight">
                {ended ? 'GO' : formatClock(state.remainingMs / 1000)}
              </p>
            </div>
            {state.status === 'running' ? (
              <div className="flex items-center gap-2">
                <Pressable
                  onClick={() => addRestSeconds(15)}
                  className="h-11 rounded-xl border border-line bg-surface-overlay px-3 text-sm font-bold text-content"
                >
                  +15s
                </Pressable>
                <Pressable
                  onClick={stopRest}
                  className="h-11 rounded-xl bg-volt/15 px-3 text-sm font-bold text-volt"
                >
                  Skip
                </Pressable>
              </div>
            ) : (
              <Pressable
                onClick={stopRest}
                className="h-11 rounded-xl bg-ember/20 px-4 text-sm font-bold text-ember"
              >
                Done
              </Pressable>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function RestRing({ progress, ended }: { progress: number; ended: boolean }) {
  const radius = 15;
  const circumference = 2 * Math.PI * radius;
  return (
    <svg width="38" height="38" viewBox="0 0 38 38" aria-hidden className="shrink-0">
      <circle cx="19" cy="19" r={radius} fill="none" stroke="#272734" strokeWidth="3.5" />
      <circle
        cx="19"
        cy="19"
        r={radius}
        fill="none"
        stroke={ended ? '#FF7A29' : '#3E8BFF'}
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={circumference * (1 - progress)}
        transform="rotate(-90 19 19)"
        style={{ transition: 'stroke-dashoffset 0.25s linear' }}
      />
    </svg>
  );
}
