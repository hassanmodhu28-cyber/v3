'use client';

import dynamic from 'next/dynamic';
import { motion } from 'framer-motion';
import type { ProgramDay, Workout, WorkoutSet } from '@/lib/types';
import { Pressable } from './Pressable';

// WebGL is client-only by definition; never SSR the canvas (static export
// prerenders every page to HTML at build time).
const Dumbbell3D = dynamic(() => import('./Dumbbell3D'), {
  ssr: false,
  loading: () => <div className="h-44" />,
});

interface DashboardHeroProps {
  suggested: ProgramDay | null;
  active: Workout | null;
  activeSets: WorkoutSet[];
  exerciseCount: number;
  suggestedDoneToday: boolean;
  onStart: () => void;
  onResume: () => void;
}

export function DashboardHero({
  suggested,
  active,
  activeSets,
  exerciseCount,
  suggestedDoneToday,
  onStart,
  onResume,
}: DashboardHeroProps) {
  const day = active
    ? null
    : suggested;
  const activeDone = activeSets.filter((s) => s.completed).length;
  const progress =
    activeSets.length > 0 ? Math.round((activeDone / activeSets.length) * 100) : 0;

  return (
    <section className="relative overflow-hidden rounded-3xl border border-line bg-gradient-to-b from-surface-raise to-surface p-5 shadow-card">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-20 left-1/2 h-56 w-56 -translate-x-1/2 rounded-full bg-volt/15 blur-3xl"
      />
      <div className="relative h-44">
        <Dumbbell3D />
      </div>

      <div className="relative text-center">
        {active ? (
          <>
            <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-ember">
              In progress
            </p>
            <h2 className="mt-1.5 text-3xl font-black tracking-tight">Keep going</h2>
            <p className="mt-1 text-sm text-content-dim">
              {activeDone}/{activeSets.length} sets done
              {activeSets.length > 0 && (
                <>
                  {' · '}
                  <span className="text-volt">{progress}%</span>
                </>
              )}
            </p>
            <Pressable
              onClick={onResume}
              className="mt-4 h-12 w-full rounded-2xl bg-ember text-base font-bold text-ink shadow-glow"
            >
              Resume workout
            </Pressable>
          </>
        ) : (
          <>
            <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-volt">
              {suggestedDoneToday ? 'Done today — up next' : "Today's session"}
            </p>
            <motion.h2
              key={day?.id ?? 'none'}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-1.5 text-3xl font-black tracking-tight"
            >
              {day?.name ?? 'Rest'}
            </motion.h2>
            <p className="mt-1 text-sm text-content-dim">
              {exerciseCount > 0
                ? `${exerciseCount} exercises`
                : 'An empty day — add exercises after starting'}
            </p>
            <Pressable
              onClick={onStart}
              disabled={!day}
              className="mt-4 h-12 w-full rounded-2xl bg-volt text-base font-bold text-ink shadow-glow disabled:opacity-40"
            >
              {day ? `Start ${day.name}` : 'All done today'}
            </Pressable>
          </>
        )}
      </div>
    </section>
  );
}
