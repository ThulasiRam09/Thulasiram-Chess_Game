import React from 'react';
import { Clock } from 'lucide-react';
import { formatClock } from '../../utils/chessHelpers';

interface GameTimerProps {
  timeMs: number | null;
  active: boolean;
}

export const GameTimer: React.FC<GameTimerProps> = ({ timeMs, active }) => {
  const isLow = timeMs !== null && timeMs <= 20000 && timeMs > 0;
  const isCritical = timeMs !== null && timeMs <= 10000;

  return (
    <div
      className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl font-mono text-sm sm:text-base font-semibold border transition-all ${
        active
          ? isCritical
            ? 'bg-rose-500/25 border-rose-400/60 text-rose-200 shadow-[0_0_16px_rgba(244,63,94,0.3)] animate-pulse'
            : isLow
              ? 'bg-amber-500/20 border-amber-400/50 text-amber-200'
              : 'bg-cyan-500/20 border-cyan-400/50 text-cyan-100 shadow-[0_0_16px_rgba(34,211,238,0.2)]'
          : 'bg-white/[0.04] border-white/10 text-slate-400'
      }`}
    >
      <Clock className="w-3.5 h-3.5 shrink-0" />
      <span>{formatClock(timeMs)}</span>
    </div>
  );
};
