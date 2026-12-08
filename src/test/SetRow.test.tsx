// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SetRow } from '@/components/SetRow';
import type { WorkoutSet } from '@/lib/types';

afterEach(cleanup);

const baseSet: WorkoutSet = {
  id: 's1',
  workoutId: 'w1',
  exerciseId: 'e1',
  index: 1,
  weight: null,
  reps: null,
  completed: false,
  completedAt: null,
  createdAt: 0,
};

const input = (label: RegExp) => screen.getByLabelText(label) as HTMLInputElement;
const button = (label: RegExp) => screen.getByRole('button', { name: label }) as HTMLButtonElement;

describe('SetRow', () => {
  it('renders the set number with empty weight and reps fields', () => {
    render(<SetRow set={baseSet} onValues={vi.fn()} onComplete={vi.fn()} />);
    expect(input(/weight for set 1/i).value).toBe('');
    expect(input(/reps for set 1/i).value).toBe('');
  });

  it('blocks completing until both weight and reps are entered', async () => {
    const user = userEvent.setup();
    const onComplete = vi.fn();
    render(<SetRow set={baseSet} onValues={vi.fn()} onComplete={onComplete} />);

    const complete = button(/complete set 1/i);
    expect(complete.disabled).toBe(true);

    await user.type(input(/weight for set 1/i), '60');
    expect(complete.disabled).toBe(true);

    await user.type(input(/reps for set 1/i), '10');
    expect(complete.disabled).toBe(false);

    await user.click(complete);
    expect(onComplete).toHaveBeenCalledWith('s1', true, { weight: 60, reps: 10 });
  });

  it('persists values on blur, parsing decimals', async () => {
    const user = userEvent.setup();
    const onValues = vi.fn();
    render(<SetRow set={baseSet} onValues={onValues} onComplete={vi.fn()} />);

    await user.type(input(/weight for set 1/i), '62.5');
    await user.tab();
    expect(onValues).toHaveBeenCalledWith('s1', { weight: 62.5, reps: null });
  });

  it('skips the write when nothing changed', async () => {
    const user = userEvent.setup();
    const onValues = vi.fn();
    render(
      <SetRow
        set={{ ...baseSet, weight: 60, reps: 10 }}
        onValues={onValues}
        onComplete={vi.fn()}
      />,
    );
    await user.click(input(/weight for set 1/i)); // focus (selects all)
    await user.tab(); // blur without editing
    expect(onValues).not.toHaveBeenCalled();
  });

  it('un-completes a completed set and keeps inputs read-only', async () => {
    const user = userEvent.setup();
    const onComplete = vi.fn();
    render(
      <SetRow
        set={{ ...baseSet, weight: 60, reps: 10, completed: true, completedAt: 123 }}
        onValues={vi.fn()}
        onComplete={onComplete}
      />,
    );

    const undo = button(/undo set 1/i);
    expect(undo.getAttribute('aria-pressed')).toBe('true');
    expect(input(/weight for set 1/i).readOnly).toBe(true);

    await user.click(undo);
    expect(onComplete).toHaveBeenCalledWith('s1', false, { weight: 60, reps: 10 });
  });
});
