import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Chess, type Square } from 'chess.js';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Bot,
  Flag,
  Handshake,
  Play,
  Redo2,
  RefreshCw,
  RotateCcw,
  Shuffle,
  Undo2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ChessBoard } from '../../components/ChessBoard/ChessBoard';
import { GlassCard } from '../../components/GlassCard/GlassCard';
import { GlassButton } from '../../components/Buttons/GlassButton';
import { PlayerCard } from '../../components/PlayerCard/PlayerCard';
import { MoveHistory } from '../../components/MoveHistory/MoveHistory';
import { GameResultModal } from '../../components/GameResult/GameResultModal';
import { ConfirmModal } from '../../components/Modal/ConfirmModal';
import { BoardCustomizer } from '../../components/Customization/BoardCustomizer';
import { useAuth } from '../../context/AuthContext';
import { useSettings } from '../../context/SettingsContext';
import { useToast } from '../../context/ToastContext';
import { useGameExitGuard } from '../../context/ExitGuardContext';
import { StockfishEngine } from '../../services/stockfishService';
import { api } from '../../services/api';
import { soundManager } from '../../utils/soundManager';
import {
  DIFFICULTY_META,
  TIME_CONTROLS,
  getCapturedPieces,
} from '../../utils/chessHelpers';
import type {
  DifficultyLevel,
  MoveRecord,
  PlayerSide,
  TimeControlKey,
} from '../../types/chess';

type ColorChoice = 'white' | 'black' | 'random';

export const ComputerGamePage: React.FC = () => {
  const navigate = useNavigate();
  const { user, isAuthenticated, refreshUser } = useAuth();
  const { soundEnabled, toggleSound } = useSettings();
  const { showToast } = useToast();

  // Config state
  const [phase, setPhase] = useState<'setup' | 'playing'>('setup');
  const [colorChoice, setColorChoice] = useState<ColorChoice>('white');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('medium');
  const [timeControl, setTimeControl] = useState<TimeControlKey>('10+0');

  // Match state
  const chessRef = useRef<Chess>(new Chess());
  const engineRef = useRef<StockfishEngine | null>(null);
  const matchStartedAtRef = useRef<number>(Date.now());
  const recordedGameRef = useRef<boolean>(false);
  const playerSideRef = useRef<PlayerSide>('white');

  const [playerSide, setPlayerSide] = useState<PlayerSide>('white');
  const [orientation, setOrientation] = useState<PlayerSide>('white');
  const [fen, setFen] = useState<string>(chessRef.current.fen());
  const [moveHistory, setMoveHistory] = useState<MoveRecord[]>([]);
  const [redoStack, setRedoStack] = useState<MoveRecord[][]>([]);
  const [undosLeft, setUndosLeft] = useState<number>(3);
  const [lastMove, setLastMove] = useState<{ from: string; to: string } | null>(null);
  const [aiThinking, setAiThinking] = useState(false);

  const [whiteTimeMs, setWhiteTimeMs] = useState<number | null>(600000);
  const [blackTimeMs, setBlackTimeMs] = useState<number | null>(600000);

  const [gameResult, setGameResult] = useState<{
    outcome: 'win' | 'loss' | 'draw';
    reason: string;
    durationSeconds: number;
    ratingDelta: number | null;
  } | null>(null);

  const [confirmAction, setConfirmAction] = useState<'resign' | 'newgame' | null>(null);
  const [resultDismissed, setResultDismissed] = useState(false);

  // Initialize Stockfish engine on mount
  useEffect(() => {
    engineRef.current = new StockfishEngine();
    return () => {
      engineRef.current?.terminate();
      engineRef.current = null;
    };
  }, []);

  const currentTurn: PlayerSide = chessRef.current.turn() === 'w' ? 'white' : 'black';
  const aiSide: PlayerSide = playerSide === 'white' ? 'black' : 'white';
  const isMatchActive = phase === 'playing' && !gameResult;

  // Protect against accidental exit during an ongoing game
  useGameExitGuard(isMatchActive, () => {
    engineRef.current?.stop();
  });

  const finalizeMatch = useCallback(
    async (winner: PlayerSide | 'draw', reason: string, finalMoves: MoveRecord[]) => {
      if (recordedGameRef.current) return;
      recordedGameRef.current = true;

      const durationSeconds = Math.max(
        1,
        Math.round((Date.now() - matchStartedAtRef.current) / 1000)
      );
      const activeSide = playerSideRef.current;
      const outcome: 'win' | 'loss' | 'draw' =
        winner === 'draw' ? 'draw' : winner === activeSide ? 'win' : 'loss';

      if (reason === 'checkmate') {
        soundManager.playCheckmate();
      } else {
        soundManager.playGameEnd();
      }

      const payload = {
        playerColor: activeSide,
        difficulty,
        timeControl,
        winner,
        resultReason: reason,
        totalMoves: finalMoves.length,
        durationSeconds,
        finalFen: chessRef.current.fen(),
        pgn: chessRef.current.pgn(),
        moves: finalMoves.map((m) => ({
          moveNumber: m.moveNumber,
          from: m.from,
          to: m.to,
          san: m.san,
          fen: m.fen,
        })),
      };

      let ratingDelta: number | null = null;
      let saved = false;
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const res = await api.recordComputerGame(payload);
          if (res.ratingUpdate) {
            ratingDelta = res.ratingUpdate.ratingDelta;
          }
          saved = true;
          break;
        } catch (err) {
          if (attempt === 1) {
            showToast(
              'Could not save match result to your profile.',
              'error',
              err instanceof Error ? err.message : 'Please check your connection and try again.'
            );
          }
        }
      }

      if (saved && isAuthenticated) {
        await refreshUser().catch(() => undefined);
      }

      setResultDismissed(false);
      setGameResult({
        outcome,
        reason,
        durationSeconds,
        ratingDelta,
      });
    },
    [difficulty, isAuthenticated, refreshUser, showToast, timeControl]
  );

  const evaluateGameStatus = useCallback(
    (movesSnapshot: MoveRecord[]) => {
      const c = chessRef.current;
      if (c.isCheckmate()) {
        const winner: PlayerSide = c.turn() === 'w' ? 'black' : 'white';
        finalizeMatch(winner, 'checkmate', movesSnapshot);
        return true;
      }
      if (c.isStalemate()) {
        finalizeMatch('draw', 'stalemate', movesSnapshot);
        return true;
      }
      if (c.isThreefoldRepetition()) {
        finalizeMatch('draw', 'threefold repetition', movesSnapshot);
        return true;
      }
      if (c.isInsufficientMaterial()) {
        finalizeMatch('draw', 'insufficient material', movesSnapshot);
        return true;
      }
      if (c.isDraw()) {
        finalizeMatch('draw', 'fifty-move rule', movesSnapshot);
        return true;
      }
      return false;
    },
    [finalizeMatch]
  );

  const triggerAiMove = useCallback(
    async (currentMoves: MoveRecord[]) => {
      const c = chessRef.current;
      if (c.isGameOver() || recordedGameRef.current) return;
      const turnSide: PlayerSide = c.turn() === 'w' ? 'white' : 'black';
      if (turnSide === playerSideRef.current) return;

      setAiThinking(true);
      const uci = await engineRef.current?.getBestMove(c.fen(), difficulty);
      setAiThinking(false);

      if (!uci || recordedGameRef.current) return;
      // Ensure board state hasn't been reset while AI was thinking
      if ((c.turn() === 'w' ? 'white' : 'black') === playerSideRef.current) return;

      const from = uci.slice(0, 2) as Square;
      const to = uci.slice(2, 4) as Square;
      const promotion = (uci[4] as 'q' | 'r' | 'b' | 'n' | undefined) || undefined;

      try {
        const move = c.move({ from, to, promotion: promotion || 'q' });
        if (!move) return;

        if (c.inCheck()) soundManager.playCheck();
        else if (move.captured) soundManager.playCapture();
        else soundManager.playMove();

        const nextRecord: MoveRecord = {
          moveNumber: currentMoves.length + 1,
          from: move.from,
          to: move.to,
          san: move.san,
          fen: c.fen(),
          color: move.color,
        };
        const updatedMoves = [...currentMoves, nextRecord];
        setFen(c.fen());
        setLastMove({ from: move.from, to: move.to });
        setMoveHistory(updatedMoves);
        evaluateGameStatus(updatedMoves);
      } catch {
        // Ignore stale engine response
      }
    },
    [difficulty, evaluateGameStatus]
  );

  const startNewGame = useCallback(() => {
    engineRef.current?.stop();
    const resolvedSide: PlayerSide =
      colorChoice === 'random'
        ? Math.random() < 0.5
          ? 'white'
          : 'black'
        : colorChoice;

    const fresh = new Chess();
    chessRef.current = fresh;
    recordedGameRef.current = false;
    matchStartedAtRef.current = Date.now();
    playerSideRef.current = resolvedSide;

    const tcMeta = TIME_CONTROLS.find((t) => t.key === timeControl);
    const initialMs = tcMeta?.initialMs ?? null;

    setPlayerSide(resolvedSide);
    setOrientation(resolvedSide);
    setFen(fresh.fen());
    setMoveHistory([]);
    setRedoStack([]);
    setUndosLeft(3);
    setLastMove(null);
    setAiThinking(false);
    setWhiteTimeMs(initialMs);
    setBlackTimeMs(initialMs);
    setGameResult(null);
    setResultDismissed(false);
    setPhase('playing');

    soundManager.playGameStart();

    if (resolvedSide === 'black') {
      setTimeout(() => {
        triggerAiMove([]);
      }, 280);
    }
  }, [colorChoice, timeControl, triggerAiMove]);

  // Game Clock Tick
  useEffect(() => {
    if (!isMatchActive) return;
    if (whiteTimeMs === null || blackTimeMs === null) return;

    const timer = setInterval(() => {
      const turn = chessRef.current.turn();
      if (turn === 'w') {
        setWhiteTimeMs((prev) => {
          if (prev === null) return null;
          const next = Math.max(0, prev - 250);
          if (next === 0) {
            finalizeMatch('black', 'timeout', moveHistory);
          }
          return next;
        });
      } else {
        setBlackTimeMs((prev) => {
          if (prev === null) return null;
          const next = Math.max(0, prev - 250);
          if (next === 0) {
            finalizeMatch('white', 'timeout', moveHistory);
          }
          return next;
        });
      }
    }, 250);

    return () => clearInterval(timer);
  }, [isMatchActive, whiteTimeMs !== null, blackTimeMs !== null, finalizeMatch, moveHistory]);

  const handlePlayerMove = (
    from: string,
    to: string,
    promotion?: 'q' | 'r' | 'b' | 'n'
  ): boolean => {
    if (!isMatchActive || aiThinking) return false;
    const c = chessRef.current;
    const turnSide: PlayerSide = c.turn() === 'w' ? 'white' : 'black';
    if (turnSide !== playerSide) return false;

    try {
      const move = c.move({ from, to, promotion: promotion || 'q' });
      if (!move) return false;

      if (c.inCheck()) soundManager.playCheck();
      else if (move.captured) soundManager.playCapture();
      else soundManager.playMove();

      const nextRecord: MoveRecord = {
        moveNumber: moveHistory.length + 1,
        from: move.from,
        to: move.to,
        san: move.san,
        fen: c.fen(),
        color: move.color,
      };
      const updatedMoves = [...moveHistory, nextRecord];
      setFen(c.fen());
      setLastMove({ from: move.from, to: move.to });
      setMoveHistory(updatedMoves);
      setRedoStack([]);

      const ended = evaluateGameStatus(updatedMoves);
      if (!ended) {
        setTimeout(() => triggerAiMove(updatedMoves), 160);
      }
      return true;
    } catch {
      return false;
    }
  };

  const handleUndoMove = () => {
    if (!isMatchActive || aiThinking) return;
    if (moveHistory.length < 1) return;
    if (undosLeft <= 0) {
      showToast('No undos left for this match.', 'error', 'Each player gets up to 3 undos per match.');
      return;
    }

    const c = chessRef.current;
    // Undo back to player's turn (usually 2 plies: AI's reply + player's last move)
    let popped = 0;
    if ((c.turn() === 'w' ? 'white' : 'black') === playerSide && moveHistory.length >= 2) {
      c.undo();
      c.undo();
      popped = 2;
    } else if (moveHistory.length >= 1 && (c.turn() === 'w' ? 'white' : 'black') !== playerSide) {
      c.undo();
      popped = 1;
    }

    if (popped > 0) {
      const undonePlies = moveHistory.slice(moveHistory.length - popped);
      const updated = moveHistory.slice(0, moveHistory.length - popped);
      const prevLast = updated[updated.length - 1];
      const nextUndos = Math.max(0, undosLeft - 1);
      setRedoStack((prev) => [...prev, undonePlies]);
      setUndosLeft(nextUndos);
      setMoveHistory(updated);
      setFen(c.fen());
      setLastMove(prevLast ? { from: prevLast.from, to: prevLast.to } : null);
      soundManager.playMove();
      showToast(
        'Move undone',
        'info',
        nextUndos === 1 ? '1 undo remaining in this match.' : `${nextUndos} undos remaining in this match.`
      );
    }
  };

  const handleRedoMove = () => {
    if (!isMatchActive || aiThinking) return;
    if (redoStack.length === 0) return;

    const c = chessRef.current;
    const batch = redoStack[redoStack.length - 1];
    const applied: MoveRecord[] = [];

    for (const m of batch) {
      try {
        const res = c.move(m.san);
        if (res) {
          applied.push({
            moveNumber: moveHistory.length + applied.length + 1,
            from: res.from,
            to: res.to,
            san: res.san,
            fen: c.fen(),
            color: res.color,
          });
        }
      } catch {
        break;
      }
    }

    if (applied.length > 0) {
      const updatedMoves = [...moveHistory, ...applied];
      const latest = applied[applied.length - 1];
      setRedoStack((prev) => prev.slice(0, prev.length - 1));
      setMoveHistory(updatedMoves);
      setFen(c.fen());
      setLastMove({ from: latest.from, to: latest.to });
      if (c.inCheck()) soundManager.playCheck();
      else soundManager.playMove();
      evaluateGameStatus(updatedMoves);
    }
  };

  const handleOfferDraw = () => {
    if (!isMatchActive) return;
    const c = chessRef.current;
    // AI evaluates material & game length honestly before accepting or declining draw
    const { whiteAdvantage } = getCapturedPieces(c.fen());
    const playerAdv = playerSide === 'white' ? whiteAdvantage : -whiteAdvantage;
    if (moveHistory.length >= 24 && Math.abs(playerAdv) <= 1 && !c.inCheck()) {
      showToast('Chess AI accepted your draw offer.', 'info');
      finalizeMatch('draw', 'mutual agreement', moveHistory);
    } else {
      showToast('Chess AI declined the draw offer.', 'info', 'Keep playing — the position is still sharp!');
    }
  };

  const captured = useMemo(() => getCapturedPieces(fen), [fen]);
  const aiMeta = DIFFICULTY_META[difficulty];

  if (phase === 'setup') {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        <button
          type="button"
          onClick={() => navigate('/play')}
          className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white mb-6 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Play Modes
        </button>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          className="grid lg:grid-cols-12 gap-6"
        >
          {/* Left Configuration Panel */}
          <GlassCard doubleBezel className="lg:col-span-8">
            <div className="space-y-7">
              <div>
                <h1 className="text-2xl sm:text-3xl font-bold text-white">
                  Configure Computer Match
                </h1>
                <p className="text-sm text-slate-400 mt-1">
                  Customize your side, Stockfish strength, and match clock.
                </p>
              </div>

              {/* A. Choose Color */}
              <div className="space-y-3">
                <label className="text-sm font-semibold text-slate-200 block">
                  Choose Your Color
                </label>
                <div className="grid grid-cols-3 gap-3">
                  {(
                    [
                      { id: 'white', label: 'White', symbol: '♔' },
                      { id: 'random', label: 'Random', symbol: 'shuffle' },
                      { id: 'black', label: 'Black', symbol: '♚' },
                    ] as const
                  ).map((opt) => {
                    const active = colorChoice === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setColorChoice(opt.id)}
                        className={`p-3.5 rounded-2xl border flex flex-col items-center gap-1.5 transition-all ${
                          active
                            ? 'bg-violet-500/25 border-cyan-400/60 text-white shadow-[0_0_20px_rgba(56,189,248,0.18)]'
                            : 'bg-white/[0.04] border-white/10 text-slate-300 hover:border-white/25'
                        }`}
                      >
                        {opt.symbol === 'shuffle' ? (
                          <Shuffle className="w-6 h-6 text-cyan-300" />
                        ) : (
                          <span className="text-2xl leading-none">{opt.symbol}</span>
                        )}
                        <span className="text-xs sm:text-sm font-semibold">{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* B. Difficulty Levels */}
              <div className="space-y-3">
                <label className="text-sm font-semibold text-slate-200 block">
                  AI Difficulty Level
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                  {(Object.keys(DIFFICULTY_META) as DifficultyLevel[]).map((lvl) => {
                    const meta = DIFFICULTY_META[lvl];
                    const active = difficulty === lvl;
                    return (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => setDifficulty(lvl)}
                        className={`p-3 rounded-2xl border text-left transition-all ${
                          active
                            ? 'bg-violet-500/25 border-cyan-400/60 shadow-[0_0_18px_rgba(139,92,246,0.25)]'
                            : 'bg-white/[0.04] border-white/10 hover:border-white/25'
                        }`}
                      >
                        <span className="text-sm font-bold text-white block">{meta.label}</span>
                        <span className="text-[11px] font-mono text-cyan-300">
                          ~{meta.rating} ELO
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* C. Time Controls */}
              <div className="space-y-3">
                <label className="text-sm font-semibold text-slate-200 block">
                  Time Control
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                  {TIME_CONTROLS.map((tc) => {
                    const active = timeControl === tc.key;
                    return (
                      <button
                        key={tc.key}
                        type="button"
                        onClick={() => setTimeControl(tc.key)}
                        className={`p-3 rounded-2xl border text-left transition-all ${
                          active
                            ? 'bg-cyan-500/20 border-cyan-400/60 shadow-[0_0_18px_rgba(34,211,238,0.2)]'
                            : 'bg-white/[0.04] border-white/10 hover:border-white/25'
                        }`}
                      >
                        <span className="text-sm font-bold text-white block">{tc.label}</span>
                        <span className="text-[11px] text-slate-300">{tc.subtitle}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </GlassCard>

          {/* D. AI Opponent Card + Start Button */}
          <GlassCard className="lg:col-span-4 p-6 flex flex-col justify-between space-y-6">
            <div className="space-y-5">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-violet-500 to-cyan-500 flex items-center justify-center text-white shadow-[0_0_28px_rgba(139,92,246,0.4)]">
                  <Bot className="w-8 h-8" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-white">Chess AI</h2>
                  <span
                    className={`inline-block mt-1 text-xs font-semibold px-2.5 py-0.5 rounded-full border ${aiMeta.accent}`}
                  >
                    {aiMeta.label} · {aiMeta.rating}
                  </span>
                </div>
              </div>

              <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-4 space-y-2 text-sm">
                <p className="text-slate-200 font-medium">Engine Profile</p>
                <p className="text-xs text-slate-400 leading-relaxed">{aiMeta.description}</p>
              </div>

              <div className="space-y-2 text-xs text-slate-300">
                <div className="flex justify-between py-1.5 border-b border-white/10">
                  <span className="text-slate-400">Your Color</span>
                  <span className="font-semibold capitalize">{colorChoice}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-white/10">
                  <span className="text-slate-400">Time Control</span>
                  <span className="font-semibold">
                    {TIME_CONTROLS.find((t) => t.key === timeControl)?.label} (
                    {TIME_CONTROLS.find((t) => t.key === timeControl)?.subtitle})
                  </span>
                </div>
                <div className="flex justify-between py-1.5">
                  <span className="text-slate-400">Engine</span>
                  <span className="font-semibold text-cyan-300">Stockfish 16 NNUE</span>
                </div>
              </div>
            </div>

            <GlassButton
              variant="primary"
              size="lg"
              className="w-full"
              icon={<Play className="w-5 h-5" />}
              onClick={startNewGame}
            >
              Start Game
            </GlassButton>
          </GlassCard>
        </motion.div>

        {/* Chessboard & Piece Customization Preview */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.08 }}
          className="mt-6"
        >
          <GlassCard className="p-5 sm:p-6 border border-white/12 space-y-4">
            <div>
              <h2 className="text-lg font-bold text-white">Customize Your Chessboard</h2>
              <p className="text-xs text-slate-400">
                Preview and apply custom board & piece colors before starting your match.
              </p>
            </div>
            <BoardCustomizer compact />
          </GlassCard>
        </motion.div>
      </div>
    );
  }

  // Active Game Interface
  const topSide: PlayerSide = orientation === 'white' ? 'black' : 'white';
  const bottomSide: PlayerSide = orientation;

  const renderPlayerCard = (side: PlayerSide) => {
    const isAiCard = side === aiSide;
    const time = side === 'white' ? whiteTimeMs : blackTimeMs;
    const capPieces = side === 'white' ? captured.capturedByWhite : captured.capturedByBlack;
    const adv =
      side === 'white'
        ? Math.max(0, captured.whiteAdvantage)
        : Math.max(0, -captured.whiteAdvantage);

    return (
      <PlayerCard
        name={isAiCard ? 'Chess AI' : user?.username || 'You (Guest)'}
        rating={isAiCard ? aiMeta.rating : user?.rating ?? 1200}
        avatarId={user?.profilePicture}
        isAi={isAiCard}
        side={side}
        isTurn={isMatchActive && currentTurn === side}
        timeMs={time}
        capturedPieces={capPieces}
        materialAdvantage={adv}
        subtitle={isAiCard && aiThinking ? 'Thinking...' : undefined}
      />
    );
  };

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 py-4 sm:py-8">
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* LEFT SIDE: Opponent Card, Chessboard */}
        <div className="lg:col-span-7 xl:col-span-7 space-y-3">
          {renderPlayerCard(topSide)}

          <ChessBoard
            fen={fen}
            orientation={orientation}
            interactive={isMatchActive && !aiThinking}
            allowedColor={playerSide === 'white' ? 'w' : 'b'}
            lastMove={lastMove}
            onMove={handlePlayerMove}
          />

          <div className="lg:hidden">{renderPlayerCard(bottomSide)}</div>
        </div>

        {/* RIGHT SIDE: Your Profile, Move History, Game Controls */}
        <div className="lg:col-span-5 xl:col-span-5 space-y-4">
          <div className="hidden lg:block">{renderPlayerCard(bottomSide)}</div>

          {/* Match Status Pill */}
          <GlassCard className="p-4 border border-white/10 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-slate-400 uppercase tracking-wider">Match Status</p>
                <p className="text-sm font-bold text-white mt-0.5">
                  {gameResult
                    ? `Finished (${gameResult.reason})`
                    : aiThinking
                      ? 'Chess AI is calculating...'
                      : currentTurn === playerSide
                        ? 'Your Turn'
                        : "AI's Turn"}
                </p>
              </div>
              {chessRef.current.inCheck() && !gameResult && (
                <span className="px-3 py-1 rounded-full bg-rose-500/20 border border-rose-400/40 text-xs font-bold text-rose-200 animate-pulse">
                  CHECK
                </span>
              )}
            </div>

            {gameResult && resultDismissed && (
              <div className="space-y-2.5 pt-1">
                {moveHistory.length > 0 && (() => {
                  const finalMove = moveHistory[moveHistory.length - 1];
                  return (
                    <div className="rounded-xl bg-cyan-500/10 border border-cyan-400/25 px-3 py-2 text-xs text-cyan-100 flex items-center justify-between">
                      <span className="text-slate-300">Last move</span>
                      <span className="font-mono font-bold">
                        {finalMove.san} ({finalMove.from} → {finalMove.to})
                      </span>
                    </div>
                  );
                })()}
                <div className="flex flex-col sm:flex-row gap-2">
                  <GlassButton
                    variant="primary"
                    size="sm"
                    className="flex-1"
                    onClick={startNewGame}
                  >
                    Play Again
                  </GlassButton>
                  <GlassButton
                    variant="secondary"
                    size="sm"
                    className="flex-1"
                    onClick={() => setResultDismissed(false)}
                  >
                    Show Result
                  </GlassButton>
                </div>
              </div>
            )}
          </GlassCard>

          <MoveHistory moves={moveHistory} maxHeightClass="max-h-[260px]" />

          {/* Game Controls */}
          <GlassCard className="p-4 space-y-3 border border-white/10">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Game Controls
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              <GlassButton
                variant="secondary"
                size="sm"
                icon={<RotateCcw className="w-3.5 h-3.5" />}
                onClick={() => setConfirmAction('newgame')}
              >
                New Game
              </GlassButton>
              <GlassButton
                variant="secondary"
                size="sm"
                disabled={!isMatchActive || aiThinking || moveHistory.length === 0 || undosLeft <= 0}
                icon={<Undo2 className="w-3.5 h-3.5" />}
                onClick={handleUndoMove}
                title={undosLeft > 0 ? `${undosLeft} undos left in this match` : 'No undos left'}
              >
                Undo ({undosLeft})
              </GlassButton>
              <GlassButton
                variant="secondary"
                size="sm"
                disabled={!isMatchActive || aiThinking || redoStack.length === 0}
                icon={<Redo2 className="w-3.5 h-3.5" />}
                onClick={handleRedoMove}
                title="Redo undone move"
              >
                Redo
              </GlassButton>
              <GlassButton
                variant="secondary"
                size="sm"
                icon={<RefreshCw className="w-3.5 h-3.5" />}
                onClick={() => setOrientation((o) => (o === 'white' ? 'black' : 'white'))}
              >
                Flip Board
              </GlassButton>
              <GlassButton
                variant="secondary"
                size="sm"
                disabled={!isMatchActive}
                icon={<Handshake className="w-3.5 h-3.5" />}
                onClick={handleOfferDraw}
              >
                Offer Draw
              </GlassButton>
              <GlassButton
                variant="danger"
                size="sm"
                disabled={!isMatchActive}
                icon={<Flag className="w-3.5 h-3.5" />}
                onClick={() => setConfirmAction('resign')}
              >
                Resign
              </GlassButton>
              <GlassButton
                variant="secondary"
                size="sm"
                icon={
                  soundEnabled ? (
                    <Volume2 className="w-3.5 h-3.5" />
                  ) : (
                    <VolumeX className="w-3.5 h-3.5" />
                  )
                }
                onClick={toggleSound}
              >
                {soundEnabled ? 'Sound On' : 'Sound Off'}
              </GlassButton>
            </div>
          </GlassCard>
        </div>
      </div>

      {/* Confirmation Dialogs */}
      <ConfirmModal
        open={confirmAction === 'resign'}
        title="Resign Match?"
        description="Are you sure you want to resign this game against Chess AI?"
        confirmLabel="Resign"
        danger
        onCancel={() => setConfirmAction(null)}
        onConfirm={() => {
          setConfirmAction(null);
          finalizeMatch(aiSide, 'resignation', moveHistory);
        }}
      />

      <ConfirmModal
        open={confirmAction === 'newgame'}
        title="Start a New Game?"
        description="Leave the current board and return to match configuration?"
        confirmLabel="New Game"
        onCancel={() => setConfirmAction(null)}
        onConfirm={() => {
          setConfirmAction(null);
          engineRef.current?.stop();
          setPhase('setup');
        }}
      />

      {/* Result Modal */}
      <GameResultModal
        open={Boolean(gameResult) && !resultDismissed}
        outcome={gameResult?.outcome || 'draw'}
        reason={gameResult?.reason || ''}
        totalMoves={moveHistory.length}
        durationSeconds={gameResult?.durationSeconds || 0}
        ratingDelta={gameResult?.ratingDelta}
        primaryLabel="Play Again"
        onPrimaryAction={startNewGame}
        onBackHome={() => navigate('/')}
        onClose={() => setResultDismissed(true)}
      />
    </div>
  );
};
