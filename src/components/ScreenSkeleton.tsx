'use client';

/** Loading placeholder while the database opens. */
export function ScreenSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Loading">
      <div className="h-8 w-40 animate-pulse rounded-lg bg-surface-raise" />
      <div className="h-72 animate-pulse rounded-3xl bg-surface-raise" />
      <div className="h-20 animate-pulse rounded-2xl bg-surface" />
      <div className="h-20 animate-pulse rounded-2xl bg-surface" />
    </div>
  );
}
