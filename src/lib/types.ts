/** The five program days, fixed by the seed data. */
export type DayId = 'day1' | 'day2' | 'day3' | 'day4' | 'day5';

export interface ProgramDay {
  id: DayId;
  name: string;
  order: number;
  /** Days 4 (Upper) and 5 (Lower) are user-defined: they start empty. */
  userDefined: boolean;
}

export interface Exercise {
  id: string;
  dayId: DayId;
  name: string;
  order: number;
}

export type WorkoutStatus = 'active' | 'completed' | 'abandoned';

export interface Workout {
  id: string;
  dayId: DayId;
  /** Local calendar day, YYYY-MM-DD (see lib/format.ts). */
  date: string;
  startedAt: number;
  endedAt: number | null;
  status: WorkoutStatus;
}

export interface WorkoutSet {
  id: string;
  workoutId: string;
  exerciseId: string;
  /** 1-based position of the set within its exercise. */
  index: number;
  weight: number | null;
  reps: number | null;
  completed: boolean;
  completedAt: number | null;
  createdAt: number;
}
