'use client';

import { motion } from 'framer-motion';
import type { Exercise, ProgramDay } from '@/lib/types';
import { AddExerciseForm } from './AddExerciseForm';
import { Pressable } from './Pressable';

interface DayCardProps {
  day: ProgramDay;
  exercises: Exercise[];
  active: boolean;
  suggested: boolean;
  onStart: () => void;
  /** Provided only for user-defined days (Upper / Lower). */
  onAddExercise?: (name: string) => unknown;
}

export function DayCard({ day, exercises, active, suggested, onStart, onAddExercise }: DayCardProps) {
  const names = exercises.map((e) => e.name);

  return (
    <motion.article
      layout
      className={`rounded-2xl border p-4 shadow-card ${
        suggested ? 'border-volt/50 bg-volt/5' : 'border-line bg-surface'
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-content-faint">
            Day {day.order}
            {day.userDefined ? ' · yours' : ''}
          </p>
          <h3 className="text-lg font-bold leading-tight">{day.name}</h3>
        </div>
        <Pressable
          onClick={onStart}
          className={`h-11 shrink-0 rounded-xl px-5 text-sm font-bold ${
            active ? 'bg-ember text-ink' : suggested ? 'bg-volt text-ink shadow-glow' : 'bg-surface-overlay text-content'
          }`}
        >
          {active ? 'Resume' : 'Start'}
        </Pressable>
      </div>

      <p className="mt-2 text-sm leading-relaxed text-content-dim">
        {names.length === 0
          ? 'Empty day — add exercises below to make it yours.'
          : names.join(' · ')}
      </p>

      {onAddExercise && <AddExerciseForm onAdd={onAddExercise} className="mt-3" />}
    </motion.article>
  );
}
