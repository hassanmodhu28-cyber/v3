'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion } from 'framer-motion';
import { ChartIcon, DumbbellIcon, HistoryIcon, HomeIcon } from './icons';

interface Tab {
  href: string;
  label: string;
  icon: (props: React.SVGProps<SVGSVGElement>) => React.ReactElement;
  soon?: boolean;
}

const TABS: Tab[] = [
  { href: '/', label: 'Home', icon: HomeIcon },
  { href: '/workout/', label: 'Workout', icon: DumbbellIcon },
  { href: '/progress/', label: 'Progress', icon: ChartIcon, soon: true },
  { href: '/history/', label: 'History', icon: HistoryIcon, soon: true },
];

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Primary" className="pb-safe border-t border-line/70 bg-ink/85 backdrop-blur-xl">
      <ul className="grid grid-cols-4">
        {TABS.map(({ href, label, icon: Icon, soon }) => {
          const active = href === '/' ? pathname === '/' : pathname.startsWith(href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? 'page' : undefined}
                className="relative flex min-h-[56px] touch-manipulation select-none flex-col items-center justify-center gap-0.5 px-2 pb-1 pt-1.5"
              >
                {active && (
                  <motion.span
                    layoutId="nav-pill"
                    className="absolute inset-x-3 inset-y-1 rounded-2xl border border-volt/25 bg-volt/10"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                  />
                )}
                <span className={`relative z-10 ${active ? 'text-volt' : 'text-content-dim'}`}>
                  <Icon width={22} height={22} />
                </span>
                <span
                  className={`relative z-10 flex items-center gap-1 text-[11px] font-semibold tracking-wide ${
                    active ? 'text-volt' : 'text-content-dim'
                  }`}
                >
                  {label}
                  {soon && (
                    <span className="rounded-full bg-ember/15 px-1.5 py-px text-[8px] font-bold uppercase leading-relaxed text-ember">
                      Soon
                    </span>
                  )}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
