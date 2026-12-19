import React, { useState } from 'react';
import { Check, Palette, RotateCcw, Sparkles } from 'lucide-react';
import { useSettings } from '../../context/SettingsContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  BOARD_THEMES,
  DEFAULT_CUSTOM_COLORS,
  PIECE_THEMES,
  resolveBoardTheme,
  resolvePieceColors,
} from '../../utils/chessHelpers';
import { ChessPieceSvg } from '../ChessBoard/ChessPieceSvg';
import { GlassButton } from '../Buttons/GlassButton';
import type { BoardThemeId, CustomThemeColors, PieceThemeId } from '../../types/chess';

const MINI_BOARD: Array<{ type: 'p' | 'n' | 'b' | 'r' | 'q' | 'k'; color: 'w' | 'b' } | null> = [
  { type: 'r', color: 'b' }, { type: 'n', color: 'b' }, { type: 'b', color: 'b' }, { type: 'k', color: 'b' },
  { type: 'p', color: 'b' }, null, { type: 'p', color: 'b' }, { type: 'p', color: 'b' },
  null, { type: 'p', color: 'w' }, { type: 'n', color: 'w' }, null,
  { type: 'r', color: 'w' }, { type: 'q', color: 'w' }, { type: 'b', color: 'w' }, { type: 'k', color: 'w' },
];

interface BoardCustomizerProps {
  compact?: boolean;
  onApplied?: () => void;
}

export const BoardCustomizer: React.FC<BoardCustomizerProps> = ({
  compact = false,
  onApplied,
}) => {
  const {
    boardTheme,
    pieceTheme,
    customColors,
    applyThemePreferences,
    resetThemeToDefault,
  } = useSettings();
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();

  const [draftBoardTheme, setDraftBoardTheme] = useState<BoardThemeId>(boardTheme);
  const [draftPieceTheme, setDraftPieceTheme] = useState<PieceThemeId>(pieceTheme);
  const [draftCustom, setDraftCustom] = useState<CustomThemeColors>(customColors);
  const [saving, setSaving] = useState(false);

  const previewBoard = resolveBoardTheme(draftBoardTheme, draftCustom);
  const previewPieces = resolvePieceColors(draftPieceTheme, draftCustom);

  const handleApply = async () => {
    setSaving(true);
    try {
      await applyThemePreferences(
        {
          boardTheme: draftBoardTheme,
          pieceTheme: draftPieceTheme,
          customColors: draftCustom,
        },
        isAuthenticated
      );
      showToast(
        isAuthenticated ? 'Theme saved to your profile!' : 'Theme applied!',
        'success',
        `${previewBoard.name} board · ${previewPieces.name} pieces`
      );
      onApplied?.();
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    setDraftBoardTheme('ocean');
    setDraftPieceTheme('ivory-charcoal');
    setDraftCustom(DEFAULT_CUSTOM_COLORS);
    await resetThemeToDefault(isAuthenticated);
    showToast('Theme reset to default.', 'info');
  };

  const boardList = Object.values(BOARD_THEMES);
  const pieceList = Object.values(PIECE_THEMES);

  return (
    <div className={`space-y-5 ${compact ? 'text-xs' : 'text-sm'}`}>
      <div className="flex flex-col sm:flex-row gap-5 items-start">
        {/* Live Miniature Chessboard Preview */}
        <div className="w-full sm:w-44 shrink-0 space-y-2.5">
          <div
            className="double-bezel-outer p-1.5"
            style={{ boxShadow: previewBoard.ringGlow }}
          >
            <div className="grid grid-cols-4 aspect-square rounded-xl overflow-hidden border border-white/15">
              {MINI_BOARD.map((piece, i) => {
                const row = Math.floor(i / 4);
                const col = i % 4;
                const isLight = (row + col) % 2 === 0;
                return (
                  <div
                    key={i}
                    className="aspect-square flex items-center justify-center p-0.5"
                    style={{
                      backgroundColor: isLight
                        ? previewBoard.lightSquare
                        : previewBoard.darkSquare,
                    }}
                  >
                    {piece && (
                      <div className="w-[88%] h-[88%]">
                        <ChessPieceSvg
                          type={piece.type}
                          color={piece.color}
                          pieceThemeOverride={draftPieceTheme}
                          customColorsOverride={draftCustom}
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="text-center space-y-0.5">
            <p className="text-xs font-bold text-white">{previewBoard.name}</p>
            <p className="text-[11px] text-cyan-300">{previewPieces.name}</p>
          </div>
        </div>

        {/* Selectors */}
        <div className="flex-1 w-full space-y-4">
          {/* Board Themes */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-300">
              <Palette className="w-3.5 h-3.5 text-cyan-300" />
              <span>Board Color Theme</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {boardList.map((theme) => {
                const active = draftBoardTheme === theme.id;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    onClick={() => setDraftBoardTheme(theme.id)}
                    className={`flex items-center gap-2 p-2 rounded-xl border text-left transition-all ${
                      active
                        ? 'bg-violet-500/25 border-cyan-400/70 shadow-[0_0_14px_rgba(56,189,248,0.2)]'
                        : 'bg-white/[0.04] border-white/10 hover:border-white/25'
                    }`}
                  >
                    <div className="grid grid-cols-2 w-6 h-6 rounded-md overflow-hidden border border-white/20 shrink-0">
                      <span style={{ backgroundColor: theme.lightSquare }} />
                      <span style={{ backgroundColor: theme.darkSquare }} />
                      <span style={{ backgroundColor: theme.darkSquare }} />
                      <span style={{ backgroundColor: theme.lightSquare }} />
                    </div>
                    <span className="text-[11px] font-semibold text-white truncate">
                      {theme.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Piece Themes */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-300">
              <Sparkles className="w-3.5 h-3.5 text-violet-300" />
              <span>Piece Color Theme</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {pieceList.map((pt) => {
                const active = draftPieceTheme === pt.id;
                return (
                  <button
                    key={pt.id}
                    type="button"
                    onClick={() => setDraftPieceTheme(pt.id)}
                    className={`flex items-center gap-2 p-2 rounded-xl border text-left transition-all ${
                      active
                        ? 'bg-cyan-500/20 border-cyan-400/70 shadow-[0_0_14px_rgba(34,211,238,0.2)]'
                        : 'bg-white/[0.04] border-white/10 hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-center -space-x-1.5 shrink-0">
                      <span
                        className="w-4 h-4 rounded-full border border-white/30"
                        style={{ backgroundColor: pt.lightFill }}
                      />
                      <span
                        className="w-4 h-4 rounded-full border border-white/30"
                        style={{ backgroundColor: pt.darkFill }}
                      />
                    </div>
                    <span className="text-[11px] font-semibold text-white truncate">
                      {pt.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Custom Color Pickers */}
          <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-3 space-y-2.5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-300 block">
              Custom Color Picker
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="color"
                  value={draftCustom.lightSquare}
                  onChange={(e) => {
                    setDraftCustom((c) => ({ ...c, lightSquare: e.target.value }));
                    setDraftBoardTheme('custom');
                  }}
                  className="w-7 h-7 rounded-lg bg-transparent border border-white/20 cursor-pointer"
                />
                <span className="text-[11px] text-slate-300">Light Sq</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="color"
                  value={draftCustom.darkSquare}
                  onChange={(e) => {
                    setDraftCustom((c) => ({ ...c, darkSquare: e.target.value }));
                    setDraftBoardTheme('custom');
                  }}
                  className="w-7 h-7 rounded-lg bg-transparent border border-white/20 cursor-pointer"
                />
                <span className="text-[11px] text-slate-300">Dark Sq</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="color"
                  value={draftCustom.lightPiece}
                  onChange={(e) => {
                    setDraftCustom((c) => ({ ...c, lightPiece: e.target.value }));
                    setDraftPieceTheme('custom');
                  }}
                  className="w-7 h-7 rounded-lg bg-transparent border border-white/20 cursor-pointer"
                />
                <span className="text-[11px] text-slate-300">Light Pc</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="color"
                  value={draftCustom.darkPiece}
                  onChange={(e) => {
                    setDraftCustom((c) => ({ ...c, darkPiece: e.target.value }));
                    setDraftPieceTheme('custom');
                  }}
                  className="w-7 h-7 rounded-lg bg-transparent border border-white/20 cursor-pointer"
                />
                <span className="text-[11px] text-slate-300">Dark Pc</span>
              </label>
            </div>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
        <GlassButton
          type="button"
          variant="secondary"
          size="sm"
          icon={<RotateCcw className="w-3.5 h-3.5" />}
          onClick={handleReset}
        >
          Reset to Default
        </GlassButton>
        <GlassButton
          type="button"
          variant="primary"
          size="sm"
          disabled={saving}
          icon={<Check className="w-3.5 h-3.5" />}
          onClick={handleApply}
        >
          {saving ? 'Saving...' : isAuthenticated ? 'Save & Apply Theme' : 'Apply Theme'}
        </GlassButton>
      </div>
    </div>
  );
};
