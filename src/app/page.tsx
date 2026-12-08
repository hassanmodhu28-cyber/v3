'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useWorkouts } from '@/state/WorkoutProvider';
import { formatToday, toDateKey } from '@/lib/format';
import { computeWeekSummary } from '@/lib/summary';
import type { DayId } from '@/lib/types';
import { PageTransition } from '@/components/PageTransition';
import { ScreenSkeleton } from '@/components/ScreenSkeleton';
import { DashboardHero } from '@/components/DashboardHero';
import { WeekStrip } from '@/components/WeekStrip';
import { WeekSummary } from '@/components/WeekSummary';
import { DayCard } from '@/components/DayCard';
import { ConfirmSheet } from '@/components/ConfirmSheet';

export default function DashboardPage() {
  const router = useRouter();
  const {
    status,
    days,
    exercisesByDay,
    workouts,
    setsByWorkout,
    activeWorkout,
    suggestedDay,
    startWorkout,
    addExerciseToDay,
  } = useWorkouts();

  // Set when the user tries to start another day while a session is active.
  const [pendingDay, setPendingDay] = useState<DayId | null>(null);

  const todayKey = toDateKey(new Date());
  const weekSummary = useMemo(
    () => computeWeekSummary(workouts, setsByWorkout, Date.now() - 7 * 24 * 60 * 60 * 1000),
    [workouts, setsByWorkout],
  );

  const suggestedDoneToday =
    suggestedDay !== null &&
    workouts.some((w) => w.date === todayKey && w.dayId === suggestedDay.id && w.status !== 'abandoned');

  const suggestedExerciseCount = suggestedDay ? (exercisesByDay[suggestedDay.id] ?? []).length : 0;

  const handleStart = (dayId: DayId) => {
    if (activeWorkout && activeWorkout.dayId !== dayId) {
      setPendingDay(dayId);
      return;
    }
    void startWorkout(dayId).then((w) => {
      if (w) router.push('/workout/');
    });
  };

  const confirmReplace = async () => {
    const dayId = pendingDay;
    setPendingDay(null);
    if (!dayId) return;
    const w = await startWorkout(dayId);
    if (w) router.push('/workout/');
  };

  if (status === 'loading' && days.length === 0) {
    return <ScreenSkeleton />;
  }

  return (
    <PageTransition>
      <header className="flex items-end justify-between pb-4 pt-1">
        <div>
          <h1 className="text-[28px] font-black leading-none tracking-tight">
            IRON<span className="text-volt">LOG</span>
          </h1>
          <p className="mt-1.5 text-[11px] font-semibold uppercase tracking-[0.25em] text-content-dim">
            {formatToday(new Date())}
          </p>
        </div>
      </header>

      <DashboardHero
        suggested={suggestedDay}
        active={activeWorkout}
        activeSets={activeWorkout ? (setsByWorkout[activeWorkout.id] ?? []) : []}
        exerciseCount={suggestedExerciseCount}
        suggestedDoneToday={suggestedDoneToday}
        onStart={() => suggestedDay && handleStart(suggestedDay.id)}
        onResume={() => router.push('/workout/')}
      />

      <WeekStrip workouts={workouts} />
      <WeekSummary summary={weekSummary} />

      <section aria-label="The program" className="mt-6">
        <h2 className="mb-3 px-1 text-[11px] font-bold uppercase tracking-[0.25em] text-content-faint">
          The program
        </h2>
        <div className="space-y-3">
          {days.map((day) => (
            <DayCard
              key={day.id}
              day={day}
              exercises={exercisesByDay[day.id] ?? []}
              active={activeWorkout?.dayId === day.id}
              suggested={suggestedDay?.id === day.id && activeWorkout === null}
              onStart={() => handleStart(day.id)}
              onAddExercise={
                day.userDefined ? (name) => addExerciseToDay(day.id, name) : undefined
              }
            />
          ))}
        </div>
        <p className="mt-4 px-1 text-xs leading-relaxed text-content-faint">
          Days 4 and 5 are yours — add exercises any time. Progress charts, PR
          detection and full history arrive in a coming update.
        </p>
      </section>

      <ConfirmSheet
        open={pendingDay !== null}
        title="Discard current session?"
        body="You have a workout in progress. Starting a different day marks it as discarded — its logged sets stay in your history."
        confirmLabel="Discard & start"
        tone="danger"
        onConfirm={() => void confirmReplace()}
        onCancel={() => setPendingDay(null)}
      />
    </PageTransition>
  );
}
