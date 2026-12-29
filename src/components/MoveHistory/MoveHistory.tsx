import React, { useEffect, useRef } from 'react';
import { History } from 'lucide-react';
import type { MoveRecord } from '../../types/chess';

interface MoveHistoryProps {
  moves: MoveRecord[];
  maxHeightClass?: string;
}

export const MoveHistory: React.FC<MoveHistoryProps> = ({
  moves,
  maxHeightClass = 'max-h-[260px]',
}) => {
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [moves.length]);

  const pairs: Array<{ num: number; white?: MoveRecord; black?: MoveRecord }> = [];
  for (let i = 0; i < moves.length; i += 2) {
    pairs.push({
      num: Math.floor(i / 2) + 1,
      white: moves[i],
      black: moves[i + 1],
    });
  }

  return (
    <div className="glass-panel rounded-2xl p-4 flex flex-col border border-white/10">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-white">
          <History className="w-4 h-4 text-violet-300" />
          <span>Move History</span>
        </div>
        <span className="text-xs font-mono text-slate-400">{moves.length} plies</span>
      </div>

      <div
        ref={scrollRef}
        className={`overflow-y-auto pr-1 ${maxHeightClass} min-h-[120px]`}
      >
        {pairs.length === 0 ? (
          <div className="h-[110px] flex items-center justify-center text-xs text-slate-400 text-center">
            Moves will appear here once the match begins.
          </div>
        ) : (
          <div className="space-y-1 text-xs sm:text-sm font-mono">
            {pairs.map((pair, idx) => {
              const isLastPair = idx === pairs.length - 1;
              const whiteIsLast = isLastPair && !pair.black && Boolean(pair.white);
              const blackIsLast = isLastPair && Boolean(pair.black);
              return (
                <div
                  key={pair.num}
                  className="grid grid-cols-[36px_1fr_1fr] items-center rounded-lg px-2 py-1 odd:bg-white/[0.03]"
                >
                  <span className="text-slate-500">{pair.num}.</span>
                  <span
                    className={`font-medium w-fit ${
                      whiteIsLast
                        ? 'bg-cyan-500/20 text-cyan-200 px-1.5 py-0.5 rounded'
                        : 'text-slate-100'
                    }`}
                  >
                    {pair.white?.san || ''}
                  </span>
                  <span
                    className={`font-medium w-fit ${
                      blackIsLast
                        ? 'bg-cyan-500/20 text-cyan-200 px-1.5 py-0.5 rounded'
                        : 'text-cyan-200'
                    }`}
                  >
                    {pair.black?.san || ''}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
