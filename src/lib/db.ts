import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import {
  DEFAULT_SETS_PER_EXERCISE,
  PROGRAM_DAY_IDS,
  PROGRAM_DAYS,
  PROGRAM_EXERCISES,
  SEED_VERSION,
} from './program';
import { toDateKey } from './format';
import type { DayId, Exercise, ProgramDay, Workout, WorkoutSet, WorkoutStatus } from './types';

const DB_NAME = 'ironlog';
const DB_VERSION = 1;

/**
 * Every data-layer failure the UI renders a state for. Thrown for both
 * IndexedDB I/O errors (cause: the original DOMException) and validation
 * errors, so the provider can show one consistent message shape.
 */
export class DataLayerError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message);
    this.name = 'DataLayerError';
    if (options?.cause !== undefined) this.cause = options.cause;
  }
}

interface IronLogDB extends DBSchema {
  meta: { key: string; value: { key: string; value: number } };
  days: { key: DayId; value: ProgramDay; indexes: { 'by-order': number } };
  exercises: { key: string; value: Exercise; indexes: { 'by-day': DayId } };
  workouts: { key: string; value: Workout; indexes: { 'by-date': string; 'by-status': string } };
  sets: {
    key: string;
    value: WorkoutSet;
    indexes: { 'by-workout': string; 'by-exercise': string };
  };
}

let dbPromise: Promise<IDBPDatabase<IronLogDB>> | null = null;

function open(): Promise<IDBPDatabase<IronLogDB>> {
  return openDB<IronLogDB>(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains('days')) {
        db.createObjectStore('days', { keyPath: 'id' }).createIndex('by-order', 'order');
      }
      if (!db.objectStoreNames.contains('exercises')) {
        db
          .createObjectStore('exercises', { keyPath: 'id' })
          .createIndex('by-day', 'dayId');
      }
      if (!db.objectStoreNames.contains('workouts')) {
        const workouts = db.createObjectStore('workouts', { keyPath: 'id' });
        workouts.createIndex('by-date', 'date');
        workouts.createIndex('by-status', 'status');
      }
      if (!db.objectStoreNames.contains('sets')) {
        const sets = db.createObjectStore('sets', { keyPath: 'id' });
        sets.createIndex('by-workout', 'workoutId');
        sets.createIndex('by-exercise', 'exerciseId');
      }
      if (!db.objectStoreNames.contains('meta')) {
        db.createObjectStore('meta');
      }
    },
    blocked() {
      // Another tab still holds an older schema open; it must be closed.
      console.warn('[IronLog] A stale tab is blocking the database upgrade.');
    },
  });
}

export function getDB(): Promise<IDBPDatabase<IronLogDB>> {
  if (!dbPromise) {
    dbPromise = open().catch((cause) => {
      throw new DataLayerError(
        'Could not open the local database. Workouts cannot be saved right now.',
        { cause },
      );
    });
    // A hard failure (e.g. storage disabled) must not poison later attempts.
    dbPromise.catch(() => {
      dbPromise = null;
    });
  }
  return dbPromise;
}

/** Runs `fn` with the DB and converts any throw into a DataLayerError. */
async function withDB<T>(label: string, fn: (db: IDBPDatabase<IronLogDB>) => Promise<T>): Promise<T> {
  const db = await getDB();
  try {
    return await fn(db);
  } catch (cause) {
    if (cause instanceof DataLayerError) throw cause;
    throw new DataLayerError(label, { cause });
  }
}

export function uid(prefix: string): string {
  const rand =
    globalThis.crypto?.randomUUID?.() ??
    `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}_${rand}`;
}

/**
 * Strictly increasing timestamps: two workouts started in the same real
 * millisecond still get a stable, chronological order everywhere.
 */
let lastTimestamp = 0;
function nextTimestamp(): number {
  lastTimestamp = Math.max(Date.now(), lastTimestamp + 1);
  return lastTimestamp;
}

/* ------------------------------------------------------------------ */
/* Program template                                                    */
/* ------------------------------------------------------------------ */

/**
 * Installs the training program once. Uses put() (upsert) so a future
 * SEED_VERSION bump refreshes the template without wiping user-added
 * exercises on days 4/5 or any logged history.
 */
export async function seedProgram(): Promise<void> {
  await withDB('Could not install the training program.', async (db) => {
    const seeded = await db.get('meta', 'seedVersion');
    if (seeded && seeded.value >= SEED_VERSION) return;

    const tx = db.transaction(['days', 'exercises', 'meta'], 'readwrite');
    for (const day of PROGRAM_DAYS) void tx.objectStore('days').put(day);
    for (const ex of PROGRAM_EXERCISES) void tx.objectStore('exercises').put(ex);
    void tx.objectStore('meta').put({ key: 'seedVersion', value: SEED_VERSION }, 'seedVersion');
    await tx.done;
  });
}

export async function listDays(): Promise<ProgramDay[]> {
  return withDB('Could not load the program days.', async (db) =>
    (await db.getAll('days')).sort((a, b) => a.order - b.order),
  );
}

export async function listExercisesByDay(): Promise<Record<DayId, Exercise[]>> {
  return withDB('Could not load the exercises.', async (db) => {
    const result = {} as Record<DayId, Exercise[]>;
    for (const dayId of PROGRAM_DAY_IDS) result[dayId] = [];
    for (const ex of await db.getAll('exercises')) {
      (result[ex.dayId] ??= []).push(ex);
    }
    for (const dayId of Object.keys(result) as DayId[]) {
      result[dayId].sort((a, b) => a.order - b.order);
    }
    return result;
  });
}

/* ------------------------------------------------------------------ */
/* Workouts                                                            */
/* ------------------------------------------------------------------ */

export async function getActiveWorkout(): Promise<Workout | null> {
  return withDB('Could not check for an active workout.', async (db) => {
    const actives = await db.getAllFromIndex('workouts', 'by-status', 'active');
    if (actives.length <= 1) return actives[0] ?? null;
    // Defensive: if multiple actives ever exist, keep the newest, drop the rest.
    actives.sort((a, b) => b.startedAt - a.startedAt);
    const tx = db.transaction('workouts', 'readwrite');
    for (const w of actives.slice(1)) {
      void tx.store.put({ ...w, status: 'abandoned' as WorkoutStatus, endedAt: w.startedAt });
    }
    await tx.done;
    return actives[0];
  });
}

export async function listRecentWorkouts(limit = 60): Promise<Workout[]> {
  return withDB('Could not load recent workouts.', async (db) =>
    (await db.getAll('workouts')).sort((a, b) => b.startedAt - a.startedAt).slice(0, limit),
  );
}

/**
 * Sets from the most recent COMPLETED workout for an exercise — used to
 * prefill a new session so you only edit what changed.
 */
async function lastCompletedSets(
  db: IDBPDatabase<IronLogDB>,
  exerciseId: string,
): Promise<WorkoutSet[]> {
  const all = await db.getAllFromIndex('sets', 'by-exercise', exerciseId);
  const byWorkout = new Map<string, WorkoutSet[]>();
  for (const s of all) {
    if (!s.completed) continue;
    const list = byWorkout.get(s.workoutId) ?? [];
    list.push(s);
    byWorkout.set(s.workoutId, list);
  }
  if (byWorkout.size === 0) return [];

  let best: { startedAt: number; sets: WorkoutSet[] } | null = null;
  for (const [workoutId, sets] of byWorkout) {
    const w = await db.get('workouts', workoutId);
    if (!w) continue;
    if (!best || w.startedAt > best.startedAt) {
      best = { startedAt: w.startedAt, sets: [...sets].sort((a, b) => a.index - b.index) };
    }
  }
  return best?.sets ?? [];
}

/**
 * Opens a workout session for a day and pre-creates its set rows:
 * at least 3 per exercise, more if the last session used more, with weight
 * and reps carried over from that session. Days 4/5 with no exercises simply
 * produce an empty (still editable) session.
 */
export async function startWorkout(dayId: DayId): Promise<Workout> {
  return withDB('Could not start the workout.', async (db) => {
    const day = await db.get('days', dayId);
    if (!day) throw new DataLayerError(`Unknown program day "${dayId}".`);

    // Complete all reads BEFORE opening the write transaction — an IndexedDB
    // transaction auto-commits while you await something outside it.
    const exercises = (await db.getAllFromIndex('exercises', 'by-day', dayId)).sort(
      (a, b) => a.order - b.order,
    );
    const history = await Promise.all(exercises.map((ex) => lastCompletedSets(db, ex.id)));

    const now = nextTimestamp();
    const workout: Workout = {
      id: uid('w'),
      dayId,
      date: toDateKey(new Date(now)),
      startedAt: now,
      endedAt: null,
      status: 'active',
    };

    const tx = db.transaction(['workouts', 'sets'], 'readwrite');
    void tx.objectStore('workouts').put(workout);
    exercises.forEach((ex, i) => {
      const previous = history[i];
      const setCount = Math.max(DEFAULT_SETS_PER_EXERCISE, previous.length);
      for (let j = 0; j < setCount; j++) {
        const carry = previous[j] ?? previous[previous.length - 1] ?? null;
        void tx.objectStore('sets').put({
          id: uid('s'),
          workoutId: workout.id,
          exerciseId: ex.id,
          index: j + 1,
          weight: carry?.weight ?? null,
          reps: carry?.reps ?? null,
          completed: false,
          completedAt: null,
          createdAt: now,
        });
      }
    });
    await tx.done;
    return workout;
  });
}

/** completed | abandoned — both remove the session from "active". */
export async function setWorkoutStatus(
  workoutId: string,
  status: Exclude<WorkoutStatus, 'active'>,
): Promise<void> {
  return withDB('Could not close the workout.', async (db) => {
    const w = await db.get('workouts', workoutId);
    if (!w) throw new DataLayerError('That workout no longer exists.');
    await db.put('workouts', { ...w, status, endedAt: Date.now() });
  });
}

/* ------------------------------------------------------------------ */
/* Sets                                                               */
/* ------------------------------------------------------------------ */

export async function getWorkoutSets(workoutId: string): Promise<WorkoutSet[]> {
  return withDB('Could not load the sets for this workout.', async (db) =>
    (await db.getAllFromIndex('sets', 'by-workout', workoutId)).sort(
      (a, b) => a.index - b.index || a.id.localeCompare(b.id),
    ),
  );
}

export async function getSetsForWorkouts(
  workoutIds: string[],
): Promise<Record<string, WorkoutSet[]>> {
  return withDB('Could not load set history.', async (db) => {
    const out: Record<string, WorkoutSet[]> = {};
    await Promise.all(
      workoutIds.map(async (id) => {
        out[id] = (await db.getAllFromIndex('sets', 'by-workout', id)).sort(
          (a, b) => a.index - b.index || a.id.localeCompare(b.id),
        );
      }),
    );
    return out;
  });
}

function validateValues(values: { weight: number | null; reps: number | null }): void {
  const checks: [string, number | null][] = [
    ['Weight', values.weight],
    ['Reps', values.reps],
  ];
  for (const [label, v] of checks) {
    if (v === null) continue;
    if (!Number.isFinite(v) || v < 0 || v > 100000) {
      throw new DataLayerError(`${label} must be a number between 0 and 100000.`);
    }
  }
}

export async function saveSetValues(
  setId: string,
  values: { weight: number | null; reps: number | null },
): Promise<void> {
  return withDB('Could not save the set.', async (db) => {
    const set = await db.get('sets', setId);
    if (!set) throw new DataLayerError('That set no longer exists.');
    validateValues(values);
    await db.put('sets', { ...set, weight: values.weight, reps: values.reps });
  });
}

/**
 * Toggles completion. `values` lets the logging UI persist the fields it is
 * holding in local state as part of the SAME read-modify-write — tapping the
 * complete button fires blur (value save) and click (completion) almost
 * simultaneously, and two independent RMW cycles would clobber each other.
 */
export async function setSetCompleted(
  setId: string,
  completed: boolean,
  values?: { weight: number | null; reps: number | null },
): Promise<WorkoutSet> {
  return withDB('Could not update the set.', async (db) => {
    const set = await db.get('sets', setId);
    if (!set) throw new DataLayerError('That set no longer exists.');
    if (values) validateValues(values);
    const next: WorkoutSet = {
      ...set,
      ...(values ? { weight: values.weight, reps: values.reps } : {}),
      completed,
      completedAt: completed ? Date.now() : null,
    };
    await db.put('sets', next);
    return next;
  });
}

/** Appends one set to an exercise, carrying over the last set's values. */
export async function addSetToExercise(
  workoutId: string,
  exerciseId: string,
): Promise<WorkoutSet> {
  return withDB('Could not add the set.', async (db) => {
    const existing = (await db.getAllFromIndex('sets', 'by-workout', workoutId)).filter(
      (s) => s.exerciseId === exerciseId,
    );
    const lastIndex = existing.reduce((max, s) => Math.max(max, s.index), 0);
    const last = existing.find((s) => s.index === lastIndex) ?? null;
    const next: WorkoutSet = {
      id: uid('s'),
      workoutId,
      exerciseId,
      index: lastIndex + 1,
      weight: last?.weight ?? null,
      reps: last?.reps ?? null,
      completed: false,
      completedAt: null,
      createdAt: Date.now(),
    };
    await db.put('sets', next);
    return next;
  });
}

/* ------------------------------------------------------------------ */
/* User-defined days (4/5)                                            */
/* ------------------------------------------------------------------ */

/**
 * Adds an exercise to a day. When a workout for that day is in progress,
 * pass its id so the new exercise gets its set rows immediately.
 */
export async function addExerciseToDay(
  dayId: DayId,
  name: string,
  options?: { activeWorkoutId?: string },
): Promise<Exercise> {
  return withDB('Could not add the exercise.', async (db) => {
    const day = await db.get('days', dayId);
    if (!day) throw new DataLayerError(`Unknown program day "${dayId}".`);

    const trimmed = name.trim();
    if (!trimmed) throw new DataLayerError('Give the exercise a name.');
    if (trimmed.length > 60) {
      throw new DataLayerError('Exercise names must be 60 characters or fewer.');
    }

    const existing = await db.getAllFromIndex('exercises', 'by-day', dayId);
    const order = existing.reduce((max, e) => Math.max(max, e.order), 0) + 1;
    const exercise: Exercise = { id: uid('e'), dayId, name: trimmed, order };
    await db.put('exercises', exercise);

    if (options?.activeWorkoutId) {
      const now = Date.now();
      const tx = db.transaction('sets', 'readwrite');
      for (let i = 0; i < DEFAULT_SETS_PER_EXERCISE; i++) {
        void tx.store.put({
          id: uid('s'),
          workoutId: options.activeWorkoutId,
          exerciseId: exercise.id,
          index: i + 1,
          weight: null,
          reps: null,
          completed: false,
          completedAt: null,
          createdAt: now,
        });
      }
      await tx.done;
    }
    return exercise;
  });
}

/* ------------------------------------------------------------------ */
/* Test helpers                                                        */
/* ------------------------------------------------------------------ */

/** Test-only: close the connection and wipe the database between suites. */
export async function __resetIronLogDBForTests(): Promise<void> {
  if (dbPromise) {
    try {
      (await dbPromise).close();
    } catch {
      // Already closed — nothing to do.
    }
    dbPromise = null;
  }
  await new Promise<void>((resolve, reject) => {
    const req = indexedDB.deleteDatabase(DB_NAME);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error ?? new Error('deleteDatabase failed'));
    req.onblocked = () => resolve();
  });
}
