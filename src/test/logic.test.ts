// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getSuggestedDay } from '@/lib/suggestions';
import { computeWeekSummary } from '@/lib/summary';
import {
  formatClock,
  formatDuration,
  formatVolume,
  lastNDayKeys,
  toDateKey,
} from '@/lib/format';
import {
  addRestSeconds,
  getRestTimer,
  startRest,
  stopRest,
} from '@/lib/restTimer';
import { PROGRAM_DAYS } from '@/lib/program';
import type { Workout, WorkoutSet } from '@/lib/types';

const T = (over: Partial<Workout>): Workout => ({
  id: 'w',
  dayId: 'day1',
  date: '2026-12-09',
  startedAt: 0,
  endedAt: null,
  status: 'completed',
  ...over,
});

describe('getSuggestedDay', () => {
  const today = '2026-12-09';

  it('suggests Day 1 with no history', () => {
    expect(getSuggestedDay(PROGRAM_DAYS, [], today)?.id).toBe('day1');
  });

  it('suggests the day after the last completed session', () => {
    const workouts = [T({ dayId: 'day1', status: 'completed', startedAt: 10 })];
    expect(getSuggestedDay(PROGRAM_DAYS, workouts, today)?.id).toBe('day2');
  });

  it('wraps around after Day 5', () => {
    const workouts = [T({ dayId: 'day5', startedAt: 10 })];
    expect(getSuggestedDay(PROGRAM_DAYS, workouts, today)?.id).toBe('day1');
  });

  it('ignores abandoned workouts when picking up the sequence', () => {
    const workouts = [
      T({ dayId: 'day2', startedAt: 20, status: 'abandoned' }),
      T({ dayId: 'day1', startedAt: 10 }),
    ];
    expect(getSuggestedDay(PROGRAM_DAYS, workouts, today)?.id).toBe('day2');
  });

  it('prefers the active workout over everything', () => {
    const workouts = [
      T({ dayId: 'day3', status: 'active', startedAt: 30 }),
      T({ dayId: 'day1', startedAt: 10 }),
    ];
    expect(getSuggestedDay(PROGRAM_DAYS, workouts, today)?.id).toBe('day3');
  });

  it('moves past a day already trained today', () => {
    const workouts = [
      T({ dayId: 'day1', date: today, startedAt: 10 }),
    ];
    expect(getSuggestedDay(PROGRAM_DAYS, workouts, today)?.id).toBe('day2');
  });

  it('returns null with no days', () => {
    expect(getSuggestedDay([], [], today)).toBeNull();
  });
});

describe('computeWeekSummary', () => {
  const S = (over: Partial<WorkoutSet>): WorkoutSet => ({
    id: 's',
    workoutId: 'w1',
    exerciseId: 'e1',
    index: 1,
    weight: 100,
    reps: 10,
    completed: true,
    completedAt: 1,
    createdAt: 0,
    ...over,
  });

  it('counts only completed workouts and their completed sets', () => {
    const workouts: Workout[] = [
      T({ id: 'w1', startedAt: 1000, status: 'completed' }),
      T({ id: 'w2', startedAt: 2000, status: 'abandoned' }),
      T({ id: 'w3', startedAt: 500, status: 'completed' }), // outside window
    ];
    const setsByWorkout: Record<string, WorkoutSet[]> = {
      w1: [S({}), S({ weight: 50, reps: 6 }), S({ completed: false, weight: 999, reps: 99 })],
      w2: [S({ workoutId: 'w2' })],
      w3: [S({ workoutId: 'w3' })],
    };
    expect(computeWeekSummary(workouts, setsByWorkout, 900)).toEqual({
      sessions: 1,
      sets: 2,
      volume: 100 * 10 + 50 * 6,
    });
  });

  it('handles empty data', () => {
    expect(computeWeekSummary([], {}, 0)).toEqual({ sessions: 0, sets: 0, volume: 0 });
  });
});

describe('formatting', () => {
  it('formats durations and countdowns', () => {
    expect(formatDuration(0)).toBe('0:00');
    expect(formatDuration(65_000)).toBe('1:05');
    expect(formatDuration(3_723_000)).toBe('1:02:03');
    expect(formatClock(0)).toBe('0:00');
    expect(formatClock(89.4)).toBe('1:30');
  });

  it('formats compact volume', () => {
    expect(formatVolume(9_999)).toBe('9999');
    expect(formatVolume(12_340)).toBe('12.3k');
  });

  it('derives local day keys', () => {
    expect(toDateKey(new Date(2026, 11, 9))).toBe('2026-12-09');
    expect(toDateKey(new Date(2026, 0, 3))).toBe('2026-01-03');
  });

  it('builds the last N day keys ending today', () => {
    const keys = lastNDayKeys(7, new Date(2026, 11, 9));
    expect(keys).toHaveLength(7);
    expect(keys[6]).toBe('2026-12-09');
    expect(keys[0]).toBe('2026-12-03');
    expect(new Set(keys).size).toBe(7);
  });
});

describe('rest timer store', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    stopRest();
  });
  afterEach(() => {
    vi.useRealTimers();
    stopRest();
  });

  it('counts down, extends and stops', () => {
    startRest(90);
    expect(getRestTimer()).toMatchObject({ status: 'running', remainingMs: 90_000 });

    vi.advanceTimersByTime(500);
    expect(getRestTimer().remainingMs).toBe(89_500);

    addRestSeconds(15);
    expect(getRestTimer().remainingMs).toBe(104_500);

    stopRest();
    expect(getRestTimer().status).toBe('idle');
  });

  it('reaches the ended state, then auto-dismisses', () => {
    startRest(0.5); // 500ms
    vi.advanceTimersByTime(600);
    expect(getRestTimer().status).toBe('ended');
    expect(getRestTimer().remainingMs).toBe(0);

    vi.advanceTimersByTime(2_500);
    expect(getRestTimer().status).toBe('idle');
  });

  it('ignores invalid durations', () => {
    startRest(-5);
    expect(getRestTimer().status).toBe('idle');
    startRest(Number.NaN);
    expect(getRestTimer().status).toBe('idle');
  });
});
