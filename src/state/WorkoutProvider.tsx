'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import * as db from '@/lib/db';
import { getSuggestedDay } from '@/lib/suggestions';
import { toDateKey } from '@/lib/format';
import type { DayId, Exercise, ProgramDay, Workout, WorkoutSet } from '@/lib/types';
interface WorkoutContextValue {
  status: 'loading' | 'ready' | 'error';
  /** Persistent storage failure — the app can't read/write data at all. */
  storageError: string | null;
  /** Last failed action (write conflict, validation) — dismissible. */
  actionError: string | null;
  days: ProgramDay[];
  exercisesByDay: Record<DayId, Exercise[]>;
  /** Recent workouts, newest first (includes the active one). */
  workouts: Workout[];
  setsByWorkout: Record<string, WorkoutSet[]>;
  activeWorkout: Workout | null;
  suggestedDay: ProgramDay | null;
  refresh: () => Promise<void>;
  startWorkout: (dayId: DayId) => Promise<Workout | null>;
  finishWorkout: (status: 'completed' | 'abandoned') => Promise<boolean>;
  addExerciseToDay: (dayId: DayId, name: string) => Promise<boolean>;
  saveSetValues: (
    setId: string,
    values: { weight: number | null; reps: number | null },
  ) => Promise<boolean>;
  toggleSetCompleted: (
    setId: string,
    completed: boolean,
    values?: { weight: number | null; reps: number | null },
  ) => Promise<void>;
  addSetToExercise: (exerciseId: string) => Promise<void>;
  dismissActionError: () => void;
}

const WorkoutContext = createContext<WorkoutContextValue | null>(null);

const EMPTY_EXERCISES: Record<DayId, Exercise[]> = {
  day1: [],
  day2: [],
  day3: [],
  day4: [],
  day5: [],
};

export function useWorkouts(): WorkoutContextValue {
  const ctx = useContext(WorkoutContext);
  if (!ctx) throw new Error('useWorkouts must be used inside <WorkoutProvider>');
  return ctx;
}

export function WorkoutProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [storageError, setStorageError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [days, setDays] = useState<ProgramDay[]>([]);
  const [exercisesByDay, setExercisesByDay] = useState<Record<DayId, Exercise[]>>(EMPTY_EXERCISES);
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [setsByWorkout, setSetsByWorkout] = useState<Record<string, WorkoutSet[]>>({});
  const [todayKey, setTodayKey] = useState(() => toDateKey(new Date()));

  const refresh = useCallback(async () => {
    try {
      await db.seedProgram();
      const [dayList, byDay, recent] = await Promise.all([
        db.listDays(),
        db.listExercisesByDay(),
        db.listRecentWorkouts(60),
      ]);
      const sets = await db.getSetsForWorkouts(recent.map((w) => w.id));
      setDays(dayList);
      setExercisesByDay(byDay);
      setWorkouts(recent);
      setSetsByWorkout(sets);
      setStatus('ready');
      setStorageError(null);
    } catch (err) {
      setStatus('error');
      setStorageError(
        err instanceof Error
          ? err.message
          : 'Something went wrong reading your training data.',
      );
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  // Re-derive "today" if the app stays open past midnight.
  useEffect(() => {
    const id = setInterval(() => setTodayKey(toDateKey(new Date())), 60_000);
    return () => clearInterval(id);
  }, []);

  const activeWorkout = useMemo(
    () => workouts.find((w) => w.status === 'active') ?? null,
    [workouts],
  );
  const suggestedDay = useMemo(
    () => getSuggestedDay(days, workouts, todayKey),
    [days, workouts, todayKey],
  );

  /** Runs a mutating action; on failure records a dismissible message. */
  const run = useCallback(async <T,>(label: string, fn: () => Promise<T>): Promise<T | null> => {
    try {
      return await fn();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : label);
      return null;
    }
  }, []);

  const applyToLocalSets = useCallback((setId: string, patch: Partial<WorkoutSet>) => {
    setSetsByWorkout((prev) => {
      const next: Record<string, WorkoutSet[]> = {};
      for (const [workoutId, sets] of Object.entries(prev)) {
        next[workoutId] = sets.map((s) => (s.id === setId ? { ...s, ...patch } : s));
      }
      return next;
    });
  }, []);

  //
  // Per-set write queue: the blur-save and the completion tap fire almost
  // simultaneously, and two unserialized read-modify-write cycles on the
  // same row can clobber each other. Serializing per setId removes the race.
  //
  const writeQueues = useRef(new Map<string, Promise<unknown>>());
  const enqueueSetWrite = useCallback(
    (setId: string, op: () => Promise<unknown>): Promise<unknown> => {
      const queues = writeQueues.current;
      const chained = (queues.get(setId) ?? Promise.resolve()).then(op, op);
      const tracked = chained.finally(() => {
        if (queues.get(setId) === tracked) queues.delete(setId);
      });
      queues.set(setId, tracked);
      return tracked;
    },
    [],
  );

  const start = useCallback(
    async (dayId: DayId) => {
      // Starting a different day while one is active abandons it (the UI
      // always confirms before calling in that case).
      if (activeWorkout && activeWorkout.dayId !== dayId) {
        await db.setWorkoutStatus(activeWorkout.id, 'abandoned');
      }
      return run('Could not start the workout.', async () => {
        const workout = await db.startWorkout(dayId);
        await refresh();
        return workout;
      });
    },
    [activeWorkout, refresh, run],
  );

  const finish = useCallback(
    async (finalStatus: 'completed' | 'abandoned') => {
      if (!activeWorkout) return false;
      const ok = await run('Could not close the workout.', async () => {
        await db.setWorkoutStatus(activeWorkout.id, finalStatus);
      });
      if (ok === null) return false;
      await refresh();
      return true;
    },
    [activeWorkout, refresh, run],
  );

  const addExercise = useCallback(
    async (dayId: DayId, name: string) => {
      const ok = await run('Could not add the exercise.', async () => {
        await db.addExerciseToDay(dayId, name, { activeWorkoutId: activeWorkout?.id });
      });
      if (ok === null) return false;
      await refresh();
      return true;
    },
    [activeWorkout, refresh, run],
  );

  const saveSetValues = useCallback(
    async (setId: string, values: { weight: number | null; reps: number | null }) => {
      const ok = await run('Could not save the set.', async () => {
        await enqueueSetWrite(setId, () => db.saveSetValues(setId, values));
        return true;
      });
      if (ok !== true) return false;
      applyToLocalSets(setId, values);
      return true;
    },
    [applyToLocalSets, enqueueSetWrite, run],
  );

  const toggleSetCompleted = useCallback(
    async (
      setId: string,
      completed: boolean,
      values?: { weight: number | null; reps: number | null },
    ) => {
      // Optimistic: flip immediately, revert if the write fails.
      const before = Object.values(setsByWorkout)
        .flat()
        .find((s) => s.id === setId);
      applyToLocalSets(setId, {
        ...(values ?? {}),
        completed,
        completedAt: completed ? Date.now() : null,
      });
      const updated = await run('Could not update the set.', () =>
        enqueueSetWrite(setId, () => db.setSetCompleted(setId, completed, values)),
      );
      if (!updated && before) {
        applyToLocalSets(setId, {
          weight: before.weight,
          reps: before.reps,
          completed: before.completed,
          completedAt: before.completedAt,
        });
      }
    },
    [applyToLocalSets, enqueueSetWrite, run, setsByWorkout],
  );

  const addSet = useCallback(
    async (exerciseId: string) => {
      if (!activeWorkout) return;
      const created = await run('Could not add the set.', () =>
        db.addSetToExercise(activeWorkout.id, exerciseId),
      );
      if (!created) return;
      setSetsByWorkout((prev) => ({
        ...prev,
        [activeWorkout.id]: [...(prev[activeWorkout.id] ?? []), created],
      }));
    },
    [activeWorkout, run],
  );

  const dismissActionError = useCallback(() => setActionError(null), []);

  const value = useMemo<WorkoutContextValue>(
    () => ({
      status,
      storageError,
      actionError,
      days,
      exercisesByDay,
      workouts,
      setsByWorkout,
      activeWorkout,
      suggestedDay,
      refresh,
      startWorkout: start,
      finishWorkout: finish,
      addExerciseToDay: addExercise,
      saveSetValues,
      toggleSetCompleted,
      addSetToExercise: addSet,
      dismissActionError,
    }),
    [
      status,
      storageError,
      actionError,
      days,
      exercisesByDay,
      workouts,
      setsByWorkout,
      activeWorkout,
      suggestedDay,
      refresh,
      start,
      finish,
      addExercise,
      saveSetValues,
      toggleSetCompleted,
      addSet,
      dismissActionError,
    ],
  );

  return <WorkoutContext.Provider value={value}>{children}</WorkoutContext.Provider>;
}
