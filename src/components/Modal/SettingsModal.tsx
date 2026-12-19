import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Palette, Volume2, VolumeX, X, Grid3X3, Sparkles } from 'lucide-react';
import { useSettings } from '../../context/SettingsContext';
import { BOARD_THEMES } from '../../utils/chessHelpers';
import type { BoardThemeId } from '../../types/chess';

export const SettingsModal: React.FC = () => {
  const {
    isSettingsOpen,
    setIsSettingsOpen,
    boardTheme,
    setBoardTheme,
    soundEnabled,
    toggleSound,
    soundVolume,
    setSoundVolume,
    showCoordinates,
    setShowCoordinates,
    showLegalMoves,
    setShowLegalMoves,
  } = useSettings();

  return (
    <AnimatePresence>
      {isSettingsOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[65] flex items-center justify-center bg-slate-950/75 backdrop-blur-md p-4"
          onClick={() => setIsSettingsOpen(false)}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.24, ease: [0.32, 0.72, 0, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="glass-panel rounded-3xl p-6 max-w-md w-full border border-white/15 shadow-2xl space-y-6"
            role="dialog"
            aria-modal="true"
            aria-label="Arena Preferences"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-violet-500/20 border border-violet-400/30 flex items-center justify-center text-violet-300">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white">Arena Preferences</h3>
                  <p className="text-xs text-slate-400">Board theme, sound & assistance</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsSettingsOpen(false)}
                className="p-2 rounded-full hover:bg-white/10 text-slate-400 hover:text-white transition-colors"
                aria-label="Close settings"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Sound Controls */}
            <div className="space-y-3 bg-white/[0.04] rounded-2xl p-4 border border-white/10">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  {soundEnabled ? (
                    <Volume2 className="w-4 h-4 text-cyan-300" />
                  ) : (
                    <VolumeX className="w-4 h-4 text-slate-400" />
                  )}
                  <span className="text-sm font-semibold text-white">Sound Effects</span>
                </div>
                <button
                  type="button"
                  onClick={toggleSound}
                  className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
                    soundEnabled
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                      : 'bg-white/10 text-slate-400 border border-white/10'
                  }`}
                >
                  {soundEnabled ? 'Enabled' : 'Muted'}
                </button>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs text-slate-400 w-14">Volume</span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={soundVolume}
                  disabled={!soundEnabled}
                  onChange={(e) => setSoundVolume(Number(e.target.value))}
                  className="flex-1 accent-violet-500 cursor-pointer disabled:opacity-40"
                />
                <span className="text-xs font-mono text-slate-300 w-9 text-right">
                  {Math.round(soundVolume * 100)}%
                </span>
              </div>
            </div>

            {/* Board Color Theme */}
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <Palette className="w-4 h-4 text-violet-300" />
                <span>Chessboard Palette</span>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                {(Object.keys(BOARD_THEMES) as BoardThemeId[]).map((id) => {
                  const theme = BOARD_THEMES[id];
                  const active = boardTheme === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setBoardTheme(id)}
                      className={`flex items-center gap-3 p-2.5 rounded-2xl border text-left transition-all ${
                        active
                          ? 'bg-violet-500/20 border-cyan-400/60 shadow-[0_0_16px_rgba(56,189,248,0.2)]'
                          : 'bg-white/[0.04] border-white/10 hover:border-white/25'
                      }`}
                    >
                      <div className="grid grid-cols-2 w-8 h-8 rounded-lg overflow-hidden border border-white/20 shrink-0">
                        <span style={{ backgroundColor: theme.lightSquare }} />
                        <span style={{ backgroundColor: theme.darkSquare }} />
                        <span style={{ backgroundColor: theme.darkSquare }} />
                        <span style={{ backgroundColor: theme.lightSquare }} />
                      </div>
                      <span className="text-xs font-semibold text-slate-100">{theme.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Board Toggles */}
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => setShowCoordinates(!showCoordinates)}
                className="w-full flex items-center justify-between p-3 rounded-2xl bg-white/[0.04] border border-white/10 hover:border-white/20 transition-colors"
              >
                <div className="flex items-center gap-2.5">
                  <Grid3X3 className="w-4 h-4 text-sky-300" />
                  <span className="text-sm text-slate-200">Board Coordinates (A–H, 1–8)</span>
                </div>
                <span
                  className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                    showCoordinates
                      ? 'bg-cyan-500/20 text-cyan-300'
                      : 'bg-white/10 text-slate-400'
                  }`}
                >
                  {showCoordinates ? 'On' : 'Off'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setShowLegalMoves(!showLegalMoves)}
                className="w-full flex items-center justify-between p-3 rounded-2xl bg-white/[0.04] border border-white/10 hover:border-white/20 transition-colors"
              >
                <div className="flex items-center gap-2.5">
                  <span className="w-3 h-3 rounded-full bg-cyan-400/70 ring-2 ring-cyan-300/30 ml-0.5" />
                  <span className="text-sm text-slate-200">Highlight Legal Moves</span>
                </div>
                <span
                  className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                    showLegalMoves
                      ? 'bg-cyan-500/20 text-cyan-300'
                      : 'bg-white/10 text-slate-400'
                  }`}
                >
                  {showLegalMoves ? 'On' : 'Off'}
                </span>
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
