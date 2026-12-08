'use client';

import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Pressable } from './Pressable';

interface ConfirmSheetProps {
  open: boolean;
  title: string;
  body?: string;
  confirmLabel: string;
  tone?: 'volt' | 'ember' | 'danger';
  onConfirm: () => void;
  onCancel: () => void;
}

/** Bottom sheet used for destructive/important confirmations. */
export function ConfirmSheet({
  open,
  title,
  body,
  confirmLabel,
  tone = 'volt',
  onConfirm,
  onCancel,
}: ConfirmSheetProps) {
  const reduce = useReducedMotion();
  const confirmClass =
    tone === 'ember'
      ? 'bg-ember text-ink'
      : tone === 'danger'
        ? 'bg-red-500/90 text-white'
        : 'bg-volt text-ink';

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="confirm-backdrop"
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onCancel}
        >
          <motion.div
            role="alertdialog"
            aria-modal="true"
            aria-label={title}
            className="w-full max-w-md rounded-t-3xl border-t border-line bg-surface-raise p-6 pb-safe shadow-card"
            initial={reduce ? { opacity: 0 } : { y: '100%' }}
            animate={reduce ? { opacity: 1 } : { y: 0 }}
            exit={reduce ? { opacity: 0 } : { y: '100%' }}
            transition={{ type: 'spring', stiffness: 380, damping: 36 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-line" aria-hidden />
            <h2 className="text-lg font-bold">{title}</h2>
            {body && <p className="mt-2 text-sm leading-relaxed text-content-dim">{body}</p>}
            <div className="mt-5 grid grid-cols-2 gap-3">
              <Pressable
                onClick={onCancel}
                className="h-12 rounded-2xl border border-line bg-surface-overlay text-sm font-bold text-content"
              >
                Cancel
              </Pressable>
              <Pressable
                onClick={onConfirm}
                className={`h-12 rounded-2xl text-sm font-bold ${confirmClass}`}
              >
                {confirmLabel}
              </Pressable>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
