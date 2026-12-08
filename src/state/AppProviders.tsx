'use client';

import { WorkoutProvider } from '@/state/WorkoutProvider';
import { AppShell } from '@/components/AppShell';

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <WorkoutProvider>
      <AppShell>{children}</AppShell>
    </WorkoutProvider>
  );
}
