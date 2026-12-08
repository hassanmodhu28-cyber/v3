'use client';

import { motion } from 'framer-motion';
import type { Exercise, WorkoutSet } from '@/lib/types';
import { SetRow } from './SetRow';
import { PlusIcon } from './icons';
import { Pressable } from './Pressable';

interface ExerciseCardProps {
  exercise: Exercise;
  sets: WorkoutSet[];
  onValues: (setId: string, values: { weight: number | null; reps: number | null }) => void;
  onComplete: (
    setId: string,
    completed: boolean,
    values: { weight: number | null; reps: number | null },
  ) => void;
  onAddSet: () => void;
}

export function ExerciseCard({ exercise, sets, onValues, onComplete, onAddSet }: ExerciseCardProps) {
  const done = sets.filter((s) => s.completed).length;

  return (
    <motion.section layout className="rounded-2xl border border-line bg-surface p-4 shadow-card">
      <header className="mb-3 flex items-baseline justify-between gap-3">
        <h3 className="text-base font-bold leading-tight">{exercise.name}</h3>
        <span className={`tabular shrink-0 text-xs font-semibold ${done === sets.length && sets.length > 0 ? 'text-volt' : 'text-content-faint'}`}>
          {done}/{sets.length}
        </span>
      </header>
      <ul className="space-y-2">
        {sets.map((set) => (
          <SetRow key={set.id} set={set} onValues={onValues} onComplete={onComplete} />
        ))}
      </ul>
      <Pressable
        onClick={onAddSet}
        className="mt-3 flex h-11 w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-line text-sm font-bold text-content-dim"
      >
        <PlusIcon width={15} height={15} />
        Add set
      </Pressable>
    </motion.section>
  );
}
