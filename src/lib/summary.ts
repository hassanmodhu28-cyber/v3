import type { Workout, WorkoutSet } from './types';

export interface WeekSummary {
  sessions: number;
  sets: number;
  volume: number;
}

/**
 * Rolling 7-day stats over COMPLETED workouts only: sessions, completed sets
 * and volume (weight x reps, summed). Kept as a pure function so it is easy
 * to reuse when the Progress charts land in a later session.
 */
export function computeWeekSummary(
  workouts: Workout[],
  setsByWorkout: Record<string, WorkoutSet[]>,
  sinceMs: number,
): WeekSummary {
  const inWindow = workouts.filter(
    (w) => w.status === 'completed' && w.startedAt >= sinceMs,
  );
  let sets = 0;
  let volume = 0;
  for (const w of inWindow) {
    for (const s of setsByWorkout[w.id] ?? []) {
      if (!s.completed) continue;
      sets += 1;
      volume += (s.weight ?? 0) * (s.reps ?? 0);
    }
  }
  return { sessions: inWindow.length, sets, volume };
}
