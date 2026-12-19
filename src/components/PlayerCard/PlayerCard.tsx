import React from 'react';
import { Bot, Wifi, WifiOff } from 'lucide-react';
import { GameTimer } from '../GameTimer/GameTimer';
import { ChessPieceSvg } from '../ChessBoard/ChessPieceSvg';
import { getAvatarPreset } from '../../utils/chessHelpers';
import type { PlayerSide } from '../../types/chess';

interface PlayerCardProps {
  name: string;
  rating?: number | string;
  avatarId?: string;
  isAi?: boolean;
  side: PlayerSide;
  isTurn: boolean;
  timeMs: number | null;
  capturedPieces: string[];
  materialAdvantage?: number;
  connected?: boolean;
  subtitle?: string;
}

export const PlayerCard: React.FC<PlayerCardProps> = ({
  name,
  rating,
  avatarId,
  isAi = false,
  side,
  isTurn,
  timeMs,
  capturedPieces,
  materialAdvantage = 0,
  connected,
  subtitle,
}) => {
  const avatar = getAvatarPreset(avatarId);
  const capturedColor = side === 'white' ? 'b' : 'w';

  return (
    <div
      className={`glass-panel rounded-2xl px-4 py-3 flex items-center justify-between gap-3 border transition-all duration-300 ${
        isTurn
          ? 'border-cyan-400/50 shadow-[0_0_24px_rgba(56,189,248,0.16)] bg-white/[0.08]'
          : 'border-white/10'
      }`}
    >
      <div className="flex items-center gap-3 min-w-0">
        <div className="relative shrink-0">
          {isAi ? (
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500 to-cyan-500 flex items-center justify-center text-white shadow-lg">
              <Bot className="w-5 h-5" />
            </div>
          ) : (
            <div
              className={`w-10 h-10 rounded-xl bg-gradient-to-br ${avatar.gradient} flex items-center justify-center text-lg text-white shadow-lg`}
            >
              {avatar.symbol}
            </div>
          )}
          <span
            className={`absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full border-2 border-[#080B14] ${
              side === 'white' ? 'bg-slate-100' : 'bg-slate-800'
            }`}
            title={`Playing as ${side}`}
          />
        </div>

        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <p className="text-sm font-bold text-white truncate">{name}</p>
            {rating !== undefined && (
              <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-white/[0.07] text-cyan-300 border border-white/10">
                {rating}
              </span>
            )}
            {connected !== undefined && (
              <span
                className={`inline-flex items-center gap-1 text-[11px] ${
                  connected ? 'text-emerald-300' : 'text-amber-300'
                }`}
                title={connected ? 'Connected' : 'Disconnected'}
              >
                {connected ? <Wifi className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 mt-0.5 min-h-[18px] flex-wrap">
            {subtitle && <span className="text-[11px] text-slate-400 mr-1">{subtitle}</span>}
            {capturedPieces.map((pieceType, idx) => (
              <span key={`${pieceType}-${idx}`} className="w-3.5 h-3.5 inline-block">
                <ChessPieceSvg
                  type={pieceType as 'p' | 'n' | 'b' | 'r' | 'q'}
                  color={capturedColor}
                />
              </span>
            ))}
            {materialAdvantage > 0 && (
              <span className="text-[11px] font-mono font-semibold text-emerald-300 ml-1">
                +{materialAdvantage}
              </span>
            )}
          </div>
        </div>
      </div>

      <GameTimer timeMs={timeMs} active={isTurn} />
    </div>
  );
};
