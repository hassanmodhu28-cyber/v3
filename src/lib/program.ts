import type { DayId, Exercise, ProgramDay } from './types';

/**
 * The pre-loaded training program. Day 1–3 content is fixed and must not be
 * altered; Days 4 and 5 are intentionally EMPTY — the user names and fills
 * them. Bump SEED_VERSION if the template ever needs to change; seeding
 * upserts, so user-added exercises and logged history survive.
 */
export const SEED_VERSION = 1;

export const DEFAULT_SETS_PER_EXERCISE = 3;

export const DEFAULT_REST_SECONDS = 90;

export const PROGRAM_DAYS: ProgramDay[] = [
  { id: 'day1', name: 'Push', order: 1, userDefined: false },
  { id: 'day2', name: 'Pull', order: 2, userDefined: false },
  { id: 'day3', name: 'Legs', order: 3, userDefined: false },
  { id: 'day4', name: 'Upper', order: 4, userDefined: true },
  { id: 'day5', name: 'Lower', order: 5, userDefined: true },
];

export const PROGRAM_DAY_IDS: DayId[] = ['day1', 'day2', 'day3', 'day4', 'day5'];

export const PROGRAM_EXERCISES: Exercise[] = [
  // Day 1 — Push
  { id: 'day1-ex1', dayId: 'day1', name: 'Incline Press', order: 1 },
  { id: 'day1-ex2', dayId: 'day1', name: 'Pec Deck', order: 2 },
  { id: 'day1-ex3', dayId: 'day1', name: 'High-to-Low Cable Fly', order: 3 },
  { id: 'day1-ex4', dayId: 'day1', name: 'Overhead Press', order: 4 },
  { id: 'day1-ex5', dayId: 'day1', name: 'Lateral Raises', order: 5 },
  { id: 'day1-ex6', dayId: 'day1', name: 'Tricep Supersets', order: 6 },
  // Day 2 — Pull
  { id: 'day2-ex1', dayId: 'day2', name: 'Lat Pulldown', order: 1 },
  { id: 'day2-ex2', dayId: 'day2', name: 'Rows', order: 2 },
  { id: 'day2-ex3', dayId: 'day2', name: 'Face Pulls', order: 3 },
  { id: 'day2-ex4', dayId: 'day2', name: 'Curls', order: 4 },
  // Day 3 — Legs
  { id: 'day3-ex1', dayId: 'day3', name: 'Hack Squat or Leg Press', order: 1 },
  { id: 'day3-ex2', dayId: 'day3', name: 'Romanian Deadlift (RDL)', order: 2 },
  { id: 'day3-ex3', dayId: 'day3', name: 'Seated Leg Curl', order: 3 },
  { id: 'day3-ex4', dayId: 'day3', name: 'Hip Thrust', order: 4 },
  { id: 'day3-ex5', dayId: 'day3', name: 'Calf Raises', order: 5 },
  // Days 4 (Upper) and 5 (Lower) start empty on purpose.
];
