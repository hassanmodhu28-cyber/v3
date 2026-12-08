'use client';

import Link from 'next/link';
import { PageTransition } from '@/components/PageTransition';
import { ChartIcon } from '@/components/icons';

/** Placeholder route — charts, PRs and trends land in a later session. */
export default function ProgressPage() {
  return (
    <PageTransition className="flex min-h-[60vh] flex-col items-center justify-center text-center">
      <div className="flex h-20 w-20 items-center justify-center rounded-3xl border border-line bg-surface text-volt">
        <ChartIcon width={34} height={34} />
      </div>
      <h1 className="mt-5 text-xl font-bold">Progress charts</h1>
      <p className="mt-2 max-w-[28ch] text-sm leading-relaxed text-content-dim">
        Coming next. Volume trends, PR tracking and a training calendar arrive in a
        follow-up session — every set you log today already feeds them.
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
