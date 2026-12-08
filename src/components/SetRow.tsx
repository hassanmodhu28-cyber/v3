'use client';

import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import type { WorkoutSet } from '@/lib/types';
import { CheckIcon } from './icons';
import { Pressable } from './Pressable';

interface SetRowProps {
  set: WorkoutSet;
  onValues: (setId: string, values: { weight: number | null; reps: number | null }) => void;
  onComplete: (
    setId: string,
    completed: boolean,
    values: { weight: number | null; reps: number | null },
  ) => void;
}

/**
 * One set line: number, weight, reps, complete toggle.
 *
 * Values are kept as raw strings while editing and parsed + persisted on
 * blur — one write per field instead of one per keystroke. Completing a set
 * fires the scale-pulse + color-sweep animation (skipped for reduced motion
 * and never replayed when a completed row merely re-mounts).
 */
export function SetRow({ set, onValues, onComplete }: SetRowProps) {
  const reduce = useReducedMotion();
  const [weight, setWeight] = useState(set.weight === null ? '' : String(set.weight));
  const [reps, setReps] = useState(set.reps === null ? '' : String(set.reps));

  // Adopt external value changes (prefill, optimistic provider updates) per
  // field — but never clobber what the user is typing, and never reset a
  // field to stale props after its own blur.
  const synced = useRef({ weight: set.weight, reps: set.reps });
  useEffect(() => {
    if (set.weight !== synced.current.weight) {
      synced.current.weight = set.weight;
      setWeight(set.weight === null ? '' : String(set.weight));
    }
    if (set.reps !== synced.current.reps) {
      synced.current.reps = set.reps;
      setReps(set.reps === null ? '' : String(set.reps));
    }
  }, [set.weight, set.reps]);

  // The sweep/pulse should only play for a false -> true transition.
  const prevCompleted = useRef(set.completed);
  const [sweepId, setSweepId] = useState(0);
  useEffect(() => {
    if (set.completed && !prevCompleted.current) setSweepId((n) => n + 1);
    prevCompleted.current = set.completed;
  }, [set.completed]);

  const parse = (raw: string): number | null => {
    const trimmed = raw.trim();
    if (trimmed === '') return null;
    const value = Number(trimmed);
    return Number.isFinite(value) && value >= 0 ? value : null;
  };

  const commit = () => {
    const values = { weight: parse(weight), reps: parse(reps) };
    const changed = values.weight !== set.weight || values.reps !== set.reps;
    if (changed) onValues(set.id, values);
  };

  const canComplete = set.completed || (parse(weight) !== null && parse(reps) !== null);

  return (
    <li className="flex items-center gap-2">
      <span
        className={`tabular w-6 shrink-0 text-center text-xs font-bold ${
          set.completed ? 'text-volt' : 'text-content-faint'
        }`}
      >
        {set.index}
      </span>

      <SetInput
        label={`Weight for set ${set.index}`}
        value={weight}
        locked={set.completed}
        onChange={(v) => {
          setWeight(v);
        }}
        onBlur={commit}
      />
      <SetInput
        label={`Reps for set ${set.index}`}
        value={reps}
        locked={set.completed}
        onChange={(v) => {
          setReps(v);
        }}
        onBlur={commit}
      />

      <Pressable
        aria-label={set.completed ? `Undo set ${set.index}` : `Complete set ${set.index}`}
        aria-pressed={set.completed}
        disabled={!canComplete}
        onClick={() =>
          onComplete(set.id, !set.completed, { weight: parse(weight), reps: parse(reps) })
        }
        className={`relative h-11 w-11 shrink-0 overflow-hidden rounded-xl border transition-colors ${
          set.completed
            ? 'border-volt bg-volt/20 text-volt'
            : 'border-line bg-surface-overlay text-content-faint disabled:opacity-40'
        }`}
      >
        <AnimatePresence>
          {set.completed && sweepId > 0 && (
            <motion.span
              key={sweepId}
              aria-hidden
              initial={reduce ? { opacity: 0.6 } : { x: '-120%' }}
              animate={reduce ? { opacity: 0 } : { x: '120%' }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.55, ease: 'easeInOut' }}
              className="absolute inset-y-0 w-full bg-gradient-to-r from-transparent via-volt/50 to-transparent"
            />
          )}
        </AnimatePresence>
        <motion.span
          className="relative flex h-full w-full items-center justify-center"
          animate={set.completed && !reduce ? { scale: [1, 1.35, 1] } : { scale: 1 }}
          transition={{ duration: 0.45, ease: 'easeOut' }}
        >
          <CheckIcon width={20} height={20} />
        </motion.span>
      </Pressable>
    </li>
  );
}

function SetInput({
  label,
  value,
  locked,
  onChange,
  onBlur,
}: {
  label: string;
  value: string;
  locked: boolean;
  onChange: (v: string) => void;
  onBlur: () => void;
}) {
  return (
    <input
      type="text"
      inputMode="decimal"
      aria-label={label}
      value={value}
      readOnly={locked}
      onFocus={(e) => e.target.select()}
      onChange={(e) => onChange(e.target.value)}
      onBlur={onBlur}
      placeholder="—"
      className={`tabular h-11 min-w-0 flex-1 rounded-xl border px-2 text-center text-base outline-none transition-colors placeholder:text-content-faint focus:border-volt/70 focus:bg-surface-raise ${
        locked
          ? 'border-volt/30 bg-volt/5 text-volt'
          : 'border-line bg-surface-overlay text-content'
      }`}
    />
  );
}
