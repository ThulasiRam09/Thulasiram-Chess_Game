import React, { useState } from 'react';
import { Chess } from 'chess.js';
import { motion } from 'framer-motion';
import { BookOpen, Lightbulb, RotateCcw, Sparkles } from 'lucide-react';
import { GlassCard } from '../../components/GlassCard/GlassCard';
import { GlassButton } from '../../components/Buttons/GlassButton';
import { ChessBoard } from '../../components/ChessBoard/ChessBoard';
import { soundManager } from '../../utils/soundManager';

interface Lesson {
  id: string;
  title: string;
  category: string;
  summary: string;
  keyPoints: string[];
  fen: string;
  prompt: string;
}

const DAILY_PUZZLES: Lesson[] = [
  {
    id: 'daily-1',
    title: 'Daily Challenge: Back-Rank Strike',
    category: 'Daily Puzzle',
    summary:
      'Black’s king is trapped behind its own pawns on g8. Find the forcing checkmate in one move!',
    keyPoints: ['Look at the open e-file leading straight to the 8th rank.', 'Verify no piece can block or capture your queen.'],
    fen: '6k1/5ppp/8/8/8/8/4Q3/4R1K1 w - - 0 1',
    prompt: 'White to move: deliver checkmate in 1 move!',
  },
  {
    id: 'daily-2',
    title: 'Daily Challenge: Rook Lift Mate',
    category: 'Daily Puzzle',
    summary:
      'White’s king cuts off the escape squares on f6 and f7. Deliver a decisive checkmate on the back rank.',
    keyPoints: ['Keep the opponent’s king boxed on the h-file.', 'Deliver check with the rook along the 8th rank.'],
    fen: '7k/5K2/8/8/8/8/8/6R1 w - - 0 1',
    prompt: 'White to move: find mate in 1 move (Hint: g1→g8 or g1→h1)!',
  },
  {
    id: 'daily-3',
    title: 'Daily Challenge: Queen’s Final Blow',
    category: 'Daily Puzzle',
    summary:
      'White’s queen and king dominate the corner. Avoid stalemate and finish with checkmate in one move.',
    keyPoints: ['Checkmate requires attacking the king directly.', 'Moving to g6 would stalemate—strike on g7 or f8 instead.'],
    fen: '7k/5Q2/6K1/8/8/8/8/8 w - - 0 1',
    prompt: 'White to move: deliver checkmate in 1 move without stalemating!',
  },
];

const LESSONS: Lesson[] = [
  DAILY_PUZZLES[Math.floor(Date.now() / 86400000) % DAILY_PUZZLES.length],
  {
    id: 'basics',
    title: '1. Chess Basics',
    category: 'Foundations',
    summary:
      'Chess is played on an 8x8 board of 64 alternating light and dark squares. White always moves first, and players alternate turns trying to checkmate the opponent’s king.',
    keyPoints: [
      'Each player begins with 16 pieces: 8 pawns, 2 rooks, 2 knights, 2 bishops, 1 queen, and 1 king.',
      'Control the four central squares (d4, e4, d5, e5) early to give your pieces maximum mobility.',
      'Files are labeled A–H and ranks 1–8; always place a light square in your bottom-right corner.',
    ],
    fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
    prompt: 'Try opening with e2 to e4 or d2 to d4 on the interactive board!',
  },
  {
    id: 'pieces',
    title: '2. Chess Pieces & Movements',
    category: 'Foundations',
    summary:
      'Every piece has a unique movement pattern and tactical value. Understanding how pieces coordinate unlocks strong attacks.',
    keyPoints: [
      'King (K): Moves 1 square in any direction. Never move into check.',
      'Queen (Q, 9 pts): Combines rook and bishop power along ranks, files, and diagonals.',
      'Rook (R, 5 pts): Moves horizontally or vertically any distance.',
      'Bishop (B, 3 pts): Glides diagonally; each bishop stays on its starting color.',
      'Knight (N, 3 pts): Jumps in an L-shape (2+1) and is the only piece that can leap over others.',
      'Pawn (P, 1 pt): Moves forward 1 square (or 2 from start) and captures 1 square diagonally forward.',
    ],
    fen: '4k3/8/8/3N4/4B3/8/2R5/4K3 w - - 0 1',
    prompt: 'Experiment moving the Knight, Bishop, and Rook freely on the open board.',
  },
  {
    id: 'special',
    title: '3. Special Moves',
    category: 'Core Mechanics',
    summary:
      'Chess has three special rules: Castling for king safety, En Passant pawn captures, and Pawn Promotion on the 8th rank.',
    keyPoints: [
      'Castling: Move the king two squares toward an unmoved rook; the rook hops over. No pieces may sit between them, and the king cannot castle out of, through, or into check.',
      'En Passant: If an enemy pawn advances two squares from its start and lands beside yours, you may capture it diagonally on the very next move.',
      'Promotion: Reaching the opposite back rank lets a pawn transform into a Queen, Rook, Bishop, or Knight.',
    ],
    fen: 'r3k2r/1P6/8/3pP3/8/8/8/R3K2R w KQkq d6 0 1',
    prompt: 'Try castling White’s king (e1→g1), promoting the b7 pawn (b7→b8), or capturing en passant (e5→d6)!',
  },
  {
    id: 'checkmate',
    title: '4. Check and Checkmate',
    category: 'Winning the Game',
    summary:
      'When a king is directly attacked, it is in Check and must escape immediately. If no legal move removes the threat, it is Checkmate and the game ends.',
    keyPoints: [
      'Three ways to escape check: Move the king, Block the attacker, or Capture the attacking piece.',
      'Back-Rank Mate: A rook or queen traps a king behind its own unmoved pawns.',
      'Scholar’s Mate & Smothered Mate show why early king safety matters.',
    ],
    fen: '6k1/5ppp/8/8/8/8/4Q3/4R1K1 w - - 0 1',
    prompt: 'Find the checkmate in one move for White (hint: Qe2 to e8)!',
  },
  {
    id: 'openings',
    title: '5. Opening Strategies',
    category: 'Strategy',
    summary:
      'Strong openings follow three golden principles rather than memorizing long lines: control the center, develop minor pieces, and castle early.',
    keyPoints: [
      'Occupy or contest e4, d4, e5, and d5 with pawns and knights.',
      'Develop Knights and Bishops before bringing out the Queen early.',
      'Castle within the first 8–10 moves to connect your rooks and shield your king.',
    ],
    fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 2 4',
    prompt: 'Play the Italian Game position: try castling kingside (e1→g1) or advancing c2→c3.',
  },
  {
    id: 'tactics',
    title: '6. Tactical Patterns',
    category: 'Tactics',
    summary:
      'Tactics are short forcing sequences that win material or force checkmate. Mastering forks, pins, and skewers wins countless games.',
    keyPoints: [
      'Fork: One piece attacks two or more enemy pieces simultaneously (Knights excel at royal forks!).',
      'Pin: Attacking a piece that cannot move without exposing a higher-value piece behind it.',
      'Skewer: Attacking a high-value piece (like a King or Queen) so it must move and leave a piece behind it exposed.',
    ],
    fen: '4k3/8/8/2n5/8/3N4/8/4K2R w - - 0 1',
    prompt: 'Explore Knight jumps and Rook files on this tactical training board.',
  },
  {
    id: 'rules',
    title: '7. Chess Rules & Draw Conditions',
    category: 'Regulations',
    summary:
      'Not every game ends in checkmate. Knowing draw rules helps you save difficult endgames—or avoid accidentally drawing a won position!',
    keyPoints: [
      'Stalemate: The player to move is NOT in check but has zero legal moves (0.5–0.5 draw).',
      'Threefold Repetition: The exact same board position occurs three times with the same player to move.',
      'Fifty-Move Rule: 50 consecutive moves by both players with no pawn move and no capture.',
      'Insufficient Material: Neither side has enough pieces to force checkmate (e.g., King vs King + Knight).',
    ],
    fen: '7k/5Q2/6K1/8/8/8/8/8 w - - 0 1',
    prompt: 'Careful! Move Qf7→g6 without stalemating, or checkmate with Qf7→g7 / Qf7→f8.',
  },
];

export const LearnPage: React.FC = () => {
  const [selectedId, setSelectedId] = useState<string>(LESSONS[0].id);
  const currentLesson = LESSONS.find((l) => l.id === selectedId) || LESSONS[0];

  const [chess, setChess] = useState<Chess>(() => new Chess(LESSONS[0].fen));
  const [fen, setFen] = useState<string>(LESSONS[0].fen);
  const [lastMove, setLastMove] = useState<{ from: string; to: string } | null>(null);
  const [statusNote, setStatusNote] = useState<string>(LESSONS[0].prompt);

  const selectLesson = (lesson: Lesson) => {
    setSelectedId(lesson.id);
    const next = new Chess(lesson.fen);
    setChess(next);
    setFen(next.fen());
    setLastMove(null);
    setStatusNote(lesson.prompt);
  };

  const resetBoard = () => {
    const next = new Chess(currentLesson.fen);
    setChess(next);
    setFen(next.fen());
    setLastMove(null);
    setStatusNote(currentLesson.prompt);
  };

  const handleMove = (
    from: string,
    to: string,
    promotion?: 'q' | 'r' | 'b' | 'n'
  ): boolean => {
    try {
      const move = chess.move({ from, to, promotion: promotion || 'q' });
      if (!move) return false;

      if (chess.isCheckmate()) {
        soundManager.playCheckmate();
        setStatusNote(`Checkmate! (${move.san}) — Brilliant tactical finish.`);
      } else if (chess.isStalemate()) {
        soundManager.playGameEnd();
        setStatusNote(`Stalemate! (${move.san}) — No legal moves left, game is drawn.`);
      } else if (chess.inCheck()) {
        soundManager.playCheck();
        setStatusNote(`Check! (${move.san})`);
      } else {
        if (move.captured) soundManager.playCapture();
        else soundManager.playMove();
        setStatusNote(`Played ${move.san}. Continue exploring or click Reset Position.`);
      }

      setFen(chess.fen());
      setLastMove({ from: move.from, to: move.to });
      return true;
    } catch {
      return false;
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-8">
      <div className="max-w-2xl">
        <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-cyan-300 mb-2">
          <BookOpen className="w-4 h-4" />
          <span>Chess Arena Academy</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-bold text-white">Learn Chess</h1>
        <p className="text-sm sm:text-base text-slate-300 mt-1">
          Master piece movements, special rules, and tactical patterns with live interactive boards.
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Left: Lesson List */}
        <div className="lg:col-span-4 space-y-2.5">
          {LESSONS.map((lesson) => {
            const active = lesson.id === currentLesson.id;
            return (
              <button
                key={lesson.id}
                type="button"
                onClick={() => selectLesson(lesson)}
                className={`w-full text-left p-4 rounded-2xl border transition-all ${
                  active
                    ? 'glass-panel border-cyan-400/55 bg-violet-500/15 shadow-[0_0_24px_rgba(56,189,248,0.14)]'
                    : 'bg-white/[0.04] border-white/10 hover:bg-white/[0.07] hover:border-white/20'
                }`}
              >
                <span className="text-[10px] uppercase tracking-wider font-semibold text-cyan-300">
                  {lesson.category}
                </span>
                <p className="text-sm sm:text-base font-bold text-white mt-0.5">{lesson.title}</p>
              </button>
            );
          })}
        </div>

        {/* Right: Lesson Details + Interactive Chessboard */}
        <motion.div
          key={currentLesson.id}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28 }}
          className="lg:col-span-8 space-y-6"
        >
          <GlassCard doubleBezel>
            <div className="grid md:grid-cols-12 gap-6 items-center">
              <div className="md:col-span-6 space-y-4">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-violet-500/20 border border-violet-400/35 text-xs font-semibold text-violet-200">
                  <Sparkles className="w-3.5 h-3.5" />
                  {currentLesson.category}
                </span>
                <h2 className="text-2xl font-bold text-white">{currentLesson.title}</h2>
                <p className="text-sm text-slate-300 leading-relaxed">{currentLesson.summary}</p>

                <ul className="space-y-2 pt-1">
                  {currentLesson.keyPoints.map((pt, i) => (
                    <li key={i} className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-200">
                      <span className="w-5 h-5 rounded-full bg-cyan-500/20 text-cyan-300 flex items-center justify-center shrink-0 mt-0.5 text-[11px] font-bold">
                        {i + 1}
                      </span>
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="md:col-span-6 space-y-3">
                <ChessBoard
                  fen={fen}
                  orientation="white"
                  interactive
                  allowedColor="both"
                  lastMove={lastMove}
                  onMove={handleMove}
                  maxWidthClass="max-w-[380px]"
                />

                <div className="glass-panel rounded-2xl p-3 border border-white/10 flex items-center justify-between gap-3">
                  <div className="flex items-start gap-2 text-xs text-cyan-200">
                    <Lightbulb className="w-4 h-4 shrink-0 text-amber-300 mt-0.5" />
                    <span>{statusNote}</span>
                  </div>
                  <GlassButton
                    variant="secondary"
                    size="sm"
                    icon={<RotateCcw className="w-3.5 h-3.5" />}
                    onClick={resetBoard}
                  >
                    Reset
                  </GlassButton>
                </div>
              </div>
            </div>
          </GlassCard>
        </motion.div>
      </div>
    </div>
  );
};
