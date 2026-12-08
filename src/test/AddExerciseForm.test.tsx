// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AddExerciseForm } from '@/components/AddExerciseForm';

afterEach(cleanup);

const nameField = () => screen.getByLabelText(/new exercise name/i) as HTMLInputElement;
const addButton = () => screen.getByRole('button', { name: /add exercise/i }) as HTMLButtonElement;

describe('AddExerciseForm', () => {
  it('submits the trimmed name and clears the field', async () => {
    const user = userEvent.setup();
    const onAdd = vi.fn().mockResolvedValue(undefined);
    render(<AddExerciseForm onAdd={onAdd} />);

    await user.type(nameField(), '  Split Squat  ');
    await user.click(addButton());

    await waitFor(() => expect(onAdd).toHaveBeenCalledWith('Split Squat'));
    expect(nameField().value).toBe('');
  });

  it('ignores empty submissions', async () => {
    const user = userEvent.setup();
    const onAdd = vi.fn().mockResolvedValue(undefined);
    render(<AddExerciseForm onAdd={onAdd} />);

    await user.click(addButton());
    expect(onAdd).not.toHaveBeenCalled();
  });

  it('is locked while an add is in flight, then unlocks', async () => {
    const user = userEvent.setup();
    let release!: () => void;
    const onAdd = vi.fn(
      () => new Promise<void>((resolve) => (release = resolve)),
    );
    render(<AddExerciseForm onAdd={onAdd} />);

    await user.type(nameField(), 'Curls');
    await user.click(addButton());
    // While the add is pending the submit button is disabled…
    expect(addButton().disabled).toBe(true);
    // …and a second submit attempt is ignored.
    await user.click(addButton());
    expect(onAdd).toHaveBeenCalledTimes(1);

    release();
    // Completion clears the field (which keeps the button disabled — by
    // design), so prove the unlock by typing a new name.
    await waitFor(() => expect(nameField().value).toBe(''));
    await user.type(nameField(), 'Rows');
    expect(addButton().disabled).toBe(false);
  });
});
