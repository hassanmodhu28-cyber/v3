'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useWorkouts } from '@/state/WorkoutProvider';
import { formatDuration, toDateKey } from '@/lib/format';
import { DEFAULT_REST_SECONDS } from '@/lib/program';
import { safeVibrate } from '@/lib/haptics';
import { startRest, stopRest } from '@/lib/restTimer';
import type { Exercise, WorkoutSet } from '@/lib/types';
import { PageTransition } from '@/components/PageTransition';
import { ScreenSkeleton } from '@/components/ScreenSkeleton';
import { ExerciseCard } from '@/components/ExerciseCard';
import { AddExerciseForm } from '@/components/AddExerciseForm';
import { ConfirmSheet } from '@/components/ConfirmSheet';
import { Pressable } from '@/components/Pressable';
import { CheckIcon, DumbbellIcon } from '@/components/icons';

export default function WorkoutPage() {
  const router = useRouter();
  const reduce = useReducedMotion();
  const {
    status,
    days,
    exercisesByDay,
    activeWorkout,
    setsByWorkout,
    saveSetValues,
    toggleSetCompleted,
    addSetToExercise,
    addExerciseToDay,
    finishWorkout,
  } = useWorkouts();

  const [confirm, setConfirm] = useState<'finish' | 'discard' | null>(null);
  const [celebrating, setCelebrating] = useState(false);

  const day = useMemo(
    () => days.find((d) => d.id === activeWorkout?.dayId) ?? null,
    [days, activeWorkout],
  );

  const sets = activeWorkout ? (setsByWorkout[activeWorkout.id] ?? []) : [];
  const exercises = activeWorkout ? (exercisesByDay[activeWorkout.dayId] ?? []) : [];

  const setsByExercise = useMemo(() => {
    const map = new Map<string, WorkoutSet[]>();
    for (const set of sets) {
      const list = map.get(set.exerciseId) ?? [];
      list.push(set);
      map.set(set.exerciseId, list);
    }
    for (const list of map.values()) list.sort((a, b) => a.index - b.index);
    return map;
  }, [sets]);

  const completedCount = sets.filter((s) => s.completed).length;

  const handleComplete = (
    setId: string,
    completed: boolean,
    values: { weight: number | null; reps: number | null },
  ) => {
    void toggleSetCompleted(setId, completed, values);
    if (completed) {
      // Haptic-style: a short buzz where supported + the visual pulse.
      safeVibrate(25);
      startRest(DEFAULT_REST_SECONDS);
    }
  };

  const handleFinish = async () => {
    setConfirm(null);
    const ok = await finishWorkout('completed');
    if (ok) {
      stopRest();
      setCelebrating(true);
      setTimeout(() => {
        setCelebrating(false);
        router.push('/');
      }, 1500);
    }
  };

  const handleDiscard = async () => {
    setConfirm(null);
    const ok = await finishWorkout('abandoned');
    if (ok) {
      stopRest();
      router.push('/');
    }
  };

  if (status === 'loading' && !activeWorkout) {
    return <ScreenSkeleton />;
  }

  if (!activeWorkout) {
    return (
      <PageTransition className="flex min-h-[60vh] flex-col items-center justify-center text-center">
        <div className="flex h-20 w-20 items-center justify-center rounded-3xl border border-line bg-surface text-content-dim">
          <DumbbellIcon width={34} height={34} />
        </div>
        <h1 className="mt-5 text-xl font-bold">No workout in progress</h1>
        <p className="mt-2 max-w-[28ch] text-sm leading-relaxed text-content-dim">
          Head to the Home tab to start today&apos;s session — IronLog picks the right
          day for you.
        </p>
        <Link
          href="/"
          className="mt-6 flex h-12 items-center rounded-2xl bg-volt px-6 text-sm font-bold text-ink shadow-glow"
        >
          Go to Home
        </Link>
      </PageTransition>
    );
  }

  return (
    <PageTransition>
      <header className="pb-4 pt-1">
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-ember">
              Day {day?.order ?? '—'} · In progress
            </p>
            <h1 className="mt-1 text-3xl font-black tracking-tight">{day?.name ?? 'Session'}</h1>
          </div>
          <div className="text-right">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-content-faint">
              Elapsed
            </p>
            <p className="tabular text-lg font-bold">
              <Elapsed startedAt={activeWorkout.startedAt} />
            </p>
          </div>
        </div>
        <p className="tabular mt-2 text-sm text-content-dim">
          {completedCount}/{sets.length} sets done
          {activeWorkout.date !== toDateKey(new Date()) && ' · started an earlier day'}
        </p>
      </header>

      <div className="space-y-4">
        {exercises.map((exercise: Exercise) => (
          <ExerciseCard
            key={exercise.id}
            exercise={exercise}
            sets={setsByExercise.get(exercise.id) ?? []}
            onValues={(setId, values) => void saveSetValues(setId, values)}
            onComplete={handleComplete}
            onAddSet={() => void addSetToExercise(exercise.id)}
          />
        ))}

        {exercises.length === 0 && (
          <section className="rounded-2xl border border-dashed border-line bg-surface p-5 text-center">
            <h2 className="text-base font-bold">This day is empty</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-content-dim">
              It&apos;s your day to build — add the first exercise and get moving.
            </p>
            <AddExerciseForm
              autoFocus
              className="mt-4"
              placeholder="e.g. Weighted Dips"
              onAdd={(name) => addExerciseToDay(activeWorkout.dayId, name)}
            />
          </section>
        )}
      </div>

      <div className="mt-6 space-y-3">
        <Pressable
          onClick={() => setConfirm('finish')}
          className="h-13 flex h-[52px] w-full items-center justify-center rounded-2xl bg-ember text-base font-bold text-ink shadow-glow"
        >
          Finish workout
        </Pressable>
        <Pressable
          onClick={() => setConfirm('discard')}
          className="h-11 w-full rounded-2xl border border-line bg-surface text-sm font-bold text-content-dim"
        >
          Discard session
        </Pressable>
      </div>

      <ConfirmSheet
        open={confirm === 'finish'}
        title="Finish this session?"
        body={
          completedCount > 0
            ? `${completedCount} completed sets will be saved to your history.`
            : 'No sets completed yet — finish anyway?'
        }
        confirmLabel="Finish & save"
        tone="ember"
        onConfirm={() => void handleFinish()}
        onCancel={() => setConfirm(null)}
      />
      <ConfirmSheet
        open={confirm === 'discard'}
        title="Discard this session?"
        body="The workout is marked discarded. Completed sets stay in your history, but it won't count as a finished session."
        confirmLabel="Discard"
        tone="danger"
        onConfirm={() => void handleDiscard()}
        onCancel={() => setConfirm(null)}
      />

      {/* Session-complete celebration: scale-pulse check, then home. */}
      <AnimatePresence>
        {celebrating && (
          <motion.div
            key="celebration"
            className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-ink/95 backdrop-blur-md"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              className="flex h-24 w-24 items-center justify-center rounded-full border border-volt/40 bg-volt/15 text-volt shadow-glow"
              initial={reduce ? { scale: 0.9 } : { scale: 0 }}
              animate={reduce ? { scale: 1 } : { scale: [0, 1.15, 1] }}
              transition={
                reduce
                  ? { duration: 0.15 }
                  : { duration: 0.6, ease: [0.22, 1, 0.36, 1] }
              }
            >
              <CheckIcon width={44} height={44} />
            </motion.div>
            <motion.h2
              className="mt-6 text-2xl font-black tracking-tight"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.25 }}
            >
              Session complete
            </motion.h2>
            <p className="mt-1.5 text-sm text-content-dim">
              {completedCount} sets logged. Nice work.
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </PageTransition>
  );
}

function Elapsed({ startedAt }: { startedAt: number }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  return <>{formatDuration(Math.max(0, now - startedAt))}</>;
}
