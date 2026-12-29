import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Award, Eye, Home, RotateCcw, Trophy, Handshake, X } from 'lucide-react';
import { GlassButton } from '../Buttons/GlassButton';
import { formatDuration } from '../../utils/chessHelpers';

interface GameResultModalProps {
  open: boolean;
  outcome: 'win' | 'loss' | 'draw';
  reason: string;
  totalMoves: number;
  durationSeconds: number;
  ratingDelta?: number | null;
  primaryLabel?: string;
  primaryDisabled?: boolean;
  onPrimaryAction: () => void;
  onBackHome: () => void;
  onClose?: () => void;
}

export const GameResultModal: React.FC<GameResultModalProps> = ({
  open,
  outcome,
  reason,
  totalMoves,
  durationSeconds,
  ratingDelta,
  primaryLabel = 'Play Again',
  primaryDisabled = false,
  onPrimaryAction,
  onBackHome,
  onClose,
}) => {
  useEffect(() => {
    if (!open || !onClose) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  const title =
    outcome === 'win' ? 'You Won!' : outcome === 'loss' ? 'You Lost!' : 'Draw!';

  const Icon = outcome === 'win' ? Trophy : outcome === 'draw' ? Handshake : Award;
  const iconTone =
    outcome === 'win'
      ? 'from-emerald-400 to-cyan-400 text-slate-950 shadow-[0_0_32px_rgba(52,211,153,0.45)]'
      : outcome === 'draw'
        ? 'from-sky-400 to-violet-400 text-slate-950 shadow-[0_0_32px_rgba(56,189,248,0.35)]'
        : 'from-rose-400 to-violet-500 text-white shadow-[0_0_32px_rgba(244,63,94,0.35)]';

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => onClose?.()}
          className={`fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/75 backdrop-blur-md p-4 ${
            onClose ? 'cursor-pointer' : ''
          }`}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 12 }}
            transition={{ duration: 0.3, ease: [0.32, 0.72, 0, 1] }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            className="double-bezel-outer max-w-md w-full cursor-default"
          >
            <div className="relative double-bezel-inner p-6 sm:p-7 text-center space-y-5">
              {onClose && (
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close and view board"
                  title="Close and view board"
                  className="absolute top-4 right-4 p-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.14] border border-white/10 text-slate-300 hover:text-white transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              )}

              <div
                className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${iconTone} flex items-center justify-center mx-auto`}
              >
                <Icon className="w-8 h-8" />
              </div>

              <div>
                <h2 className="text-2xl sm:text-3xl font-bold text-white">{title}</h2>
                <p className="text-sm text-cyan-200/90 capitalize mt-1">
                  Match ended by {reason}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="glass-panel rounded-2xl p-3.5 border border-white/10">
                  <span className="text-xs text-slate-400 block">Total Moves</span>
                  <span className="text-lg font-bold font-mono text-white mt-0.5 block">
                    {totalMoves}
                  </span>
                </div>
                <div className="glass-panel rounded-2xl p-3.5 border border-white/10">
                  <span className="text-xs text-slate-400 block">Game Duration</span>
                  <span className="text-lg font-bold font-mono text-white mt-0.5 block">
                    {formatDuration(durationSeconds)}
                  </span>
                </div>
              </div>

              {ratingDelta !== undefined && ratingDelta !== null && (
                <div className="glass-panel rounded-2xl px-4 py-2.5 border border-white/10 flex items-center justify-between text-sm">
                  <span className="text-slate-300">Rating Adjustment</span>
                  <span
                    className={`font-mono font-bold ${
                      ratingDelta >= 0 ? 'text-emerald-300' : 'text-rose-300'
                    }`}
                  >
                    {ratingDelta >= 0 ? `+${ratingDelta}` : ratingDelta} ELO
                  </span>
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-3 pt-1">
                <GlassButton
                  variant="primary"
                  className="flex-1"
                  disabled={primaryDisabled}
                  icon={<RotateCcw className="w-4 h-4" />}
                  onClick={onPrimaryAction}
                >
                  {primaryLabel}
                </GlassButton>
                <GlassButton
                  variant="secondary"
                  className="flex-1"
                  icon={<Home className="w-4 h-4" />}
                  onClick={onBackHome}
                >
                  Back to Home
                </GlassButton>
              </div>

              {onClose && (
                <div className="space-y-1.5">
                  <GlassButton
                    variant="secondary"
                    size="sm"
                    className="w-full"
                    icon={<Eye className="w-4 h-4" />}
                    onClick={onClose}
                  >
                    Close & View Final Board
                  </GlassButton>
                  <p className="text-[11px] text-slate-400">
                    Click anywhere outside to view the board
                  </p>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
