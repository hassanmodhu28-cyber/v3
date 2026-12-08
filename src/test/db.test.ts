// @vitest-environment node
import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  DataLayerError,
  __resetIronLogDBForTests,
  addExerciseToDay,
  addSetToExercise,
  getActiveWorkout,
  getSetsForWorkouts,
  getWorkoutSets,
  listDays,
  listExercisesByDay,
  listRecentWorkouts,
  saveSetValues,
  seedProgram,
  setSetCompleted,
  setWorkoutStatus,
  startWorkout,
} from '@/lib/db';
import { toDateKey } from '@/lib/format';

beforeEach(async () => {
  await __resetIronLogDBForTests();
  await seedProgram();
});

afterEach(async () => {
  await __resetIronLogDBForTests();
});

describe('seeding', () => {
  it('installs the 5 program days in order, marking days 4/5 as user-defined', async () => {
    const days = await listDays();
    expect(days.map((d) => [d.id, d.name])).toEqual([
      ['day1', 'Push'],
      ['day2', 'Pull'],
      ['day3', 'Legs'],
      ['day4', 'Upper'],
      ['day5', 'Lower'],
    ]);
    expect(days.filter((d) => d.userDefined).map((d) => d.id)).toEqual(['day4', 'day5']);
  });

  it('installs the exact Day 1–3 exercises and leaves Days 4/5 empty', async () => {
    const byDay = await listExercisesByDay();
    expect(byDay.day1.map((e) => e.name)).toEqual([
      'Incline Press',
      'Pec Deck',
      'High-to-Low Cable Fly',
      'Overhead Press',
      'Lateral Raises',
      'Tricep Supersets',
    ]);
    expect(byDay.day2.map((e) => e.name)).toEqual([
      'Lat Pulldown',
      'Rows',
      'Face Pulls',
      'Curls',
    ]);
    expect(byDay.day3.map((e) => e.name)).toEqual([
      'Hack Squat or Leg Press',
      'Romanian Deadlift (RDL)',
      'Seated Leg Curl',
      'Hip Thrust',
      'Calf Raises',
    ]);
    expect(byDay.day4).toEqual([]);
    expect(byDay.day5).toEqual([]);
  });

  it('is idempotent — reseeding never duplicates', async () => {
    await seedProgram();
    await seedProgram();
    const byDay = await listExercisesByDay();
    expect(byDay.day1).toHaveLength(6);
    expect(byDay.day2).toHaveLength(4);
    expect(byDay.day3).toHaveLength(5);
  });
});

describe('starting workouts', () => {
  it('creates an active workout with 3 blank sets per exercise', async () => {
    const workout = await startWorkout('day1');
    expect(workout.status).toBe('active');
    expect(workout.date).toBe(toDateKey(new Date()));
    expect(workout.endedAt).toBeNull();

    const sets = await getWorkoutSets(workout.id);
    expect(sets).toHaveLength(18); // 6 exercises x 3 sets

    const incline = sets.filter((s) => s.exerciseId === 'day1-ex1');
    expect(incline.map((s) => s.index)).toEqual([1, 2, 3]);
    expect(sets.every((s) => !s.completed && s.weight === null && s.reps === null)).toBe(true);

    expect(await getActiveWorkout()).toMatchObject({ id: workout.id });
  });

  it('rejects unknown days with a DataLayerError', async () => {
    await expect(startWorkout('day9' as never)).rejects.toBeInstanceOf(DataLayerError);
  });

  it('starts empty sessions for user-defined days with no exercises', async () => {
    const workout = await startWorkout('day4');
    expect(workout.status).toBe('active');
    expect(await getWorkoutSets(workout.id)).toEqual([]);
  });

  it('prefills sets from the last completed session', async () => {
    const first = await startWorkout('day2');
    const firstSets = await getWorkoutSets(first.id);
    for (const set of firstSets.filter((s) => s.exerciseId === 'day2-ex1')) {
      await saveSetValues(set.id, { weight: 60, reps: 10 });
      await setSetCompleted(set.id, true);
    }
    await setWorkoutStatus(first.id, 'completed');

    const second = await startWorkout('day2');
    const secondSets = (await getWorkoutSets(second.id)).filter(
      (s) => s.exerciseId === 'day2-ex1',
    );
    expect(secondSets).toHaveLength(3);
    expect(secondSets.every((s) => s.weight === 60 && s.reps === 10)).toBe(true);
    expect(secondSets.every((s) => !s.completed)).toBe(true);
  });
});

describe('set operations', () => {
  it('saves weight/reps and validates them', async () => {
    const workout = await startWorkout('day2');
    const [first] = await getWorkoutSets(workout.id);

    await saveSetValues(first.id, { weight: 62.5, reps: 12 });
    await expect(
      saveSetValues(first.id, { weight: -5, reps: 10 }),
    ).rejects.toBeInstanceOf(DataLayerError);
    await expect(
      saveSetValues(first.id, { weight: Number.NaN, reps: 10 }),
    ).rejects.toBeInstanceOf(DataLayerError);

    const [updated] = await getWorkoutSets(workout.id);
    expect(updated).toMatchObject({ weight: 62.5, reps: 12 });
  });

  it('marks a set complete with a timestamp and can undo it', async () => {
    const workout = await startWorkout('day1');
    const [first] = await getWorkoutSets(workout.id);

    const done = await setSetCompleted(first.id, true);
    expect(done.completed).toBe(true);
    expect(typeof done.completedAt).toBe('number');

    const undone = await setSetCompleted(first.id, false);
    expect(undone.completed).toBe(false);
    expect(undone.completedAt).toBeNull();
  });

  it('applies completion and values atomically in one write', async () => {
    // Regression: the completion tap fires right after the blur-save. The
    // UI passes its current values along so a single write lands both.
    const workout = await startWorkout('day1');
    const [first] = await getWorkoutSets(workout.id);

    const after = await setSetCompleted(first.id, true, { weight: 100, reps: 5 });
    expect(after).toMatchObject({
      weight: 100,
      reps: 5,
      completed: true,
      completedAt: expect.any(Number),
    });
  });

  it('adds a set that carries over the previous set values', async () => {
    const workout = await startWorkout('day1');
    const sets = await getWorkoutSets(workout.id);
    const last = sets.find((s) => s.exerciseId === 'day1-ex1' && s.index === 3)!;
    await saveSetValues(last.id, { weight: 80, reps: 8 });

    const added = await addSetToExercise(workout.id, 'day1-ex1');
    expect(added.index).toBe(4);
    expect(added.weight).toBe(80);
    expect(added.reps).toBe(8);

    const after = (await getWorkoutSets(workout.id)).filter(
      (s) => s.exerciseId === 'day1-ex1',
    );
    expect(after.map((s) => s.index)).toEqual([1, 2, 3, 4]);
  });
});

describe('closing workouts', () => {
  it('completing clears the active slot and orders recent workouts newest-first', async () => {
    const first = await startWorkout('day1');
    await setWorkoutStatus(first.id, 'completed');
    expect(await getActiveWorkout()).toBeNull();

    const second = await startWorkout('day2');
    const recent = await listRecentWorkouts();
    expect(recent[0].id).toBe(second.id);
    expect(recent[1].id).toBe(first.id);

    const setsByWorkout = await getSetsForWorkouts([first.id, second.id]);
    expect(setsByWorkout[first.id]).toHaveLength(18);
    expect(setsByWorkout[second.id]).toHaveLength(12);
  });

  it('abandoning also clears the active slot', async () => {
    const workout = await startWorkout('day3');
    await setWorkoutStatus(workout.id, 'abandoned');
    expect(await getActiveWorkout()).toBeNull();
  });
});

describe('user-defined days', () => {
  it('adds an exercise and rejects blank or over-long names', async () => {
    const created = await addExerciseToDay('day4', '  Weighted Dips  ');
    expect(created.name).toBe('Weighted Dips');

    const byDay = await listExercisesByDay();
    expect(byDay.day4.map((e) => e.name)).toEqual(['Weighted Dips']);

    await expect(addExerciseToDay('day4', '   ')).rejects.toBeInstanceOf(DataLayerError);
    await expect(addExerciseToDay('day4', 'x'.repeat(61))).rejects.toBeInstanceOf(
      DataLayerError,
    );
  });

  it('orders added exercises after existing ones', async () => {
    await addExerciseToDay('day5', 'Split Squat');
    await addExerciseToDay('day5', 'Leg Extension');
    const byDay = await listExercisesByDay();
    expect(byDay.day5.map((e) => [e.name, e.order])).toEqual([
      ['Split Squat', 1],
      ['Leg Extension', 2],
    ]);
  });

  it('creates live sets for the active workout when requested', async () => {
    const workout = await startWorkout('day5');
    const exercise = await addExerciseToDay('day5', 'Split Squat', {
      activeWorkoutId: workout.id,
    });

    const sets = (await getWorkoutSets(workout.id)).filter(
      (s) => s.exerciseId === exercise.id,
    );
    expect(sets.map((s) => s.index)).toEqual([1, 2, 3]);
    expect(sets.every((s) => !s.completed)).toBe(true);
  });
});
