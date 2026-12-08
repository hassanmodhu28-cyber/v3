'use client';

import { fromDateKey, lastNDayKeys, toDateKey } from '@/lib/format';
import type { Workout } from '@/lib/types';
import { CheckIcon } from './icons';

/** Last seven days with a completion marker per day; today is outlined. */
export function WeekStrip({ workouts }: { workouts: Workout[] }) {
  const todayKey = toDateKey(new Date());
  const days = lastNDayKeys(7, new Date());
  const doneByDate = new Set(
    workouts.filter((w) => w.status === 'completed').map((w) => w.date),
  );

  return (
    <section
      aria-label="Last 7 days"
      className="mt-4 flex items-stretch justify-between rounded-2xl border border-line bg-surface px-2.5 py-3"
    >
      {days.map((key) => {
        const date = fromDateKey(key);
        const done = doneByDate.has(key);
        const isToday = key === todayKey;
        return (
          <div key={key} className="flex flex-col items-center gap-1.5">
            <span
              className={`text-[10px] font-bold uppercase tracking-wider ${
                isToday ? 'text-content' : 'text-content-faint'
              }`}
            >
              {'SMTWTFS'[date.getDay()]}
            </span>
            <span
              className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold ${
                done
                  ? 'bg-volt text-ink'
                  : isToday
                    ? 'border-2 border-volt/70 text-volt'
                    : 'bg-surface-overlay text-content-faint'
              }`}
            >
              {done ? <CheckIcon width={13} height={13} strokeWidth={3} /> : date.getDate()}
            </span>
          </div>
        );
      })}
    </section>
  );
}
