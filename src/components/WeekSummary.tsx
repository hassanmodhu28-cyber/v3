'use client';

import { formatVolume } from '@/lib/format';
import type { WeekSummary as WeekSummaryData } from '@/lib/summary';

/** Rolling 7-day stats: sessions, completed sets, volume. */
export function WeekSummary({ summary }: { summary: WeekSummaryData }) {
  const cells = [
    { label: 'Sessions', value: `${summary.sessions}` },
    { label: 'Sets', value: `${summary.sets}` },
    { label: 'Volume', value: `${formatVolume(summary.volume)} kg` },
  ];
  return (
    <section aria-label="This week" className="mt-4 grid grid-cols-3 gap-3">
      {cells.map((cell) => (
        <div
          key={cell.label}
          className="rounded-2xl border border-line bg-surface p-3 text-center"
        >
          <p className="tabular text-xl font-bold leading-tight">{cell.value}</p>
          <p className="mt-0.5 text-[10px] font-bold uppercase tracking-widest text-content-faint">
            {cell.label}
          </p>
        </div>
      ))}
    </section>
  );
}
