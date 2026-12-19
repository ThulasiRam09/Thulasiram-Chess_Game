import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { GlassButton } from '../Buttons/GlassButton';
import { AlertTriangle } from 'lucide-react';

interface ConfirmModalProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  danger = false,
  onConfirm,
  onCancel,
}) => {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[65] flex items-center justify-center bg-slate-950/75 backdrop-blur-md p-4"
          onClick={onCancel}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.22, ease: [0.32, 0.72, 0, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="glass-panel rounded-3xl p-6 max-w-sm w-full border border-white/15 shadow-2xl"
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-modal-title"
          >
            <div className="flex items-start gap-3">
              <div
                className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
                  danger
                    ? 'bg-rose-500/20 text-rose-300 border border-rose-400/30'
                    : 'bg-violet-500/20 text-violet-300 border border-violet-400/30'
                }`}
              >
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 id="confirm-modal-title" className="text-lg font-bold text-white">
                  {title}
                </h3>
                <p className="text-sm text-slate-300 mt-1">{description}</p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 mt-6">
              <GlassButton variant="secondary" size="sm" onClick={onCancel}>
                {cancelLabel}
              </GlassButton>
              <GlassButton
                variant={danger ? 'danger' : 'primary'}
                size="sm"
                onClick={onConfirm}
              >
                {confirmLabel}
              </GlassButton>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
