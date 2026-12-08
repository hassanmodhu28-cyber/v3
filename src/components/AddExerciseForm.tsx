'use client';

import { useState, type FormEvent } from 'react';
import { PlusIcon } from './icons';
import { Pressable } from './Pressable';

interface AddExerciseFormProps {
  onAdd: (name: string) => unknown;
  className?: string;
  placeholder?: string;
  autoFocus?: boolean;
}

/**
 * Inline "add exercise" field for the user-defined days (Upper / Lower) and
 * for an in-progress empty session. Keeps Days 4/5 editable without
 * inventing any program content.
 */
export function AddExerciseForm({ onAdd, className = '', placeholder, autoFocus }: AddExerciseFormProps) {
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed || busy) return;
    setBusy(true);
    try {
      await onAdd(trimmed);
      setName('');
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className={`flex items-center gap-2 ${className}`}>
      <input
        type="text"
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder={placeholder ?? 'Add an exercise…'}
        aria-label="New exercise name"
        maxLength={60}
        // 16px text: below this iOS Safari zooms the viewport on focus.
        className="h-11 min-w-0 flex-1 rounded-xl border border-line bg-surface-overlay px-3 text-base outline-none transition-colors placeholder:text-content-faint focus:border-volt/70"
      />
      <Pressable
        type="submit"
        disabled={!name.trim() || busy}
        aria-label="Add exercise"
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-volt/15 text-volt disabled:opacity-40"
      >
        <PlusIcon />
      </Pressable>
    </form>
  );
}
