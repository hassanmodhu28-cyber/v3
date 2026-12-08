'use client';

import { motion, useReducedMotion } from 'framer-motion';

/**
 * Enter-only spring page transition. Exit animations would require taking
 * over routing from the App Router, which static export doesn't support —
 * an entrance spring alone keeps navigation feeling tactile.
 */
export function PageTransition({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.996 }}
      animate={reduce ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
      transition={
        reduce
          ? { duration: 0.15 }
          : { type: 'spring', stiffness: 320, damping: 30, mass: 0.9 }
      }
    >
      {children}
    </motion.div>
  );
}
