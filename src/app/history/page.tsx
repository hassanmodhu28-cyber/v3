'use client';

import Link from 'next/link';
import { PageTransition } from '@/components/PageTransition';
import { HistoryIcon } from '@/components/icons';

/** Placeholder route — full session history lands in a later session. */
export default function HistoryPage() {
  return (
    <PageTransition className="flex min-h-[60vh] flex-col items-center justify-center text-center">
      <div className="flex h-20 w-20 items-center justify-center rounded-3xl border border-line bg-surface text-volt">
        <HistoryIcon width={34} height={34} />
      </div>
      <h1 className="mt-5 text-xl font-bold">Workout history</h1>
      <p className="mt-2 max-w-[28ch] text-sm leading-relaxed text-content-dim">
        Coming next. Past sessions, totals and personal records — your data is
        already being recorded with every set.
      </p>
      <Link
        href="/"
        className="mt-6 flex h-12 items-center rounded-2xl bg-volt px-6 text-sm font-bold text-ink shadow-glow"
      >
        Back to Home
      </Link>
    </PageTransition>
  );
}
