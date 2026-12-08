import type { ProgramDay, Workout } from './types';

/**
 * Pick today's session.
 *
 * 1. An in-progress workout always wins (you should finish what you started).
 * 2. Otherwise: the day after the most recent completed session, wrapping.
 * 3. No history yet: Day 1.
 * 4. If that day was already trained today, look one further ahead so the
 *    user isn't told to repeat a session they just did.
 */
export function getSuggestedDay(
  days: ProgramDay[],
  workouts: Workout[],
  todayKey: string,
): ProgramDay | null {
  if (days.length === 0) return null;
  const sorted = [...days].sort((a, b) => a.order - b.order);

  const active = workouts.find((w) => w.status === 'active');
  if (active) return sorted.find((d) => d.id === active.dayId) ?? sorted[0];

  const trainedToday = new Set(
    workouts
      .filter((w) => w.date === todayKey && w.status !== 'abandoned')
      .map((w) => w.dayId),
  );

  const lastCompleted = workouts
    .filter((w) => w.status === 'completed')
    .sort((a, b) => b.startedAt - a.startedAt)[0];
  const lastOrder = lastCompleted
    ? (sorted.find((d) => d.id === lastCompleted.dayId)?.order ?? 0)
    : 0;

  const next = sorted.find((d) => d.order === lastOrder + 1) ?? sorted[0];
  if (trainedToday.has(next.id)) {
    return sorted.find((d) => d.order === next.order + 1) ?? sorted[0];
  }
  return next;
}
