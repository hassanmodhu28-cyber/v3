'use client';

import { motion, useReducedMotion, type HTMLMotionProps } from 'framer-motion';

type PressableProps = HTMLMotionProps<'button'>;

/**
 * Every tappable button in IronLog: press scales down slightly and springs
 * back — the "haptic-style" tactile feel. Reduced-motion users get an
 * instant color response instead of the scale animation.
 */
export function Pressable({ disabled, className, ...rest }: PressableProps) {
  const reduce = useReducedMotion();
  return (
    <motion.button
      type="button"
      disabled={disabled}
      whileTap={disabled || reduce ? undefined : { scale: 0.96 }}
      whileHover={reduce || disabled ? undefined : { scale: 1.015 }}
      transition={
        reduce
          ? { duration: 0 }
          : { type: 'spring', stiffness: 500, damping: 30, mass: 0.6 }
      }
      className={className}
      {...rest}
    />
  );
}
