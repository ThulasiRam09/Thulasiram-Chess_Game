import { Chess, type Move } from 'chess.js';
import type { DifficultyLevel } from '../types/chess';

interface DifficultyConfig {
  skillLevel: number;
  depth: number;
  moveTimeMs: number;
  multiPv: number;
  blunderWeights: number[]; // probabilities across MultiPV lines
}

const DIFFICULTY_CONFIG: Record<DifficultyLevel, DifficultyConfig> = {
  beginner: {
    skillLevel: 0,
    depth: 2,
    moveTimeMs: 180,
    multiPv: 4,
    blunderWeights: [0.3, 0.3, 0.25, 0.15],
  },
  easy: {
    skillLevel: 3,
    depth: 4,
    moveTimeMs: 260,
    multiPv: 3,
    blunderWeights: [0.55, 0.3, 0.15],
  },
  medium: {
    skillLevel: 9,
    depth: 8,
    moveTimeMs: 420,
    multiPv: 1,
    blunderWeights: [1],
  },
  hard: {
    skillLevel: 15,
    depth: 12,
    moveTimeMs: 680,
    multiPv: 1,
    blunderWeights: [1],
  },
  expert: {
    skillLevel: 20,
    depth: 15,
    moveTimeMs: 1100,
    multiPv: 1,
    blunderWeights: [1],
  },
};

const PIECE_SCORE: Record<string, number> = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 20000,
};

function evaluatePosition(chess: Chess): number {
  if (chess.isCheckmate()) {
    return chess.turn() === 'w' ? -99999 : 99999;
  }
  if (chess.isDraw()) return 0;

  let score = 0;
  const board = chess.board();
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];
      if (!piece) continue;
      const base = PIECE_SCORE[piece.type] || 0;
      const centerBonus =
        (piece.type === 'p' || piece.type === 'n' || piece.type === 'b') &&
        r >= 2 &&
        r <= 5 &&
        c >= 2 &&
        c <= 5
          ? 18
          : 0;
      const val = base + centerBonus;
      score += piece.color === 'w' ? val : -val;
    }
  }
  return score;
}

function fallbackBestMove(fen: string, difficulty: DifficultyLevel): string {
  const chess = new Chess(fen);
  const moves = chess.moves({ verbose: true });
  if (moves.length === 0) return '';

  const maximizing = chess.turn() === 'w';
  const scored: Array<{ move: Move; score: number }> = [];

  for (const m of moves) {
    chess.move(m);
    let bestReply = maximizing ? Infinity : -Infinity;
    const replies = chess.moves({ verbose: true });
    if (replies.length === 0 || difficulty === 'beginner') {
      bestReply = evaluatePosition(chess);
    } else {
      for (const r of replies.slice(0, 18)) {
        chess.move(r);
        const val = evaluatePosition(chess);
        chess.undo();
        if (maximizing) {
          if (val < bestReply) bestReply = val;
        } else {
          if (val > bestReply) bestReply = val;
        }
      }
    }
    chess.undo();
    scored.push({ move: m, score: bestReply });
  }

  scored.sort((a, b) => (maximizing ? b.score - a.score : a.score - b.score));
  const poolSize = difficulty === 'beginner' ? Math.min(4, scored.length) : difficulty === 'easy' ? Math.min(2, scored.length) : 1;
  const chosen = scored[Math.floor(Math.random() * poolSize)].move;
  return `${chosen.from}${chosen.to}${chosen.promotion || ''}`;
}

export class StockfishEngine {
  private worker: Worker | null = null;
  private isReady = false;
  private initPromise: Promise<void> | null = null;
  private currentReject: ((reason?: unknown) => void) | null = null;

  private async ensureReady(): Promise<boolean> {
    if (this.worker && this.isReady) return true;
    if (this.initPromise) {
      try {
        await this.initPromise;
        return this.isReady;
      } catch {
        return false;
      }
    }

    this.initPromise = new Promise<void>((resolve, reject) => {
      try {
        const worker = new Worker('/stockfish/stockfish.js');
        this.worker = worker;

        const timeout = setTimeout(() => {
          reject(new Error('Stockfish init timeout'));
        }, 6000);

        const onInitMessage = (event: MessageEvent<string>) => {
          const line = String(event.data || '');
          if (line.includes('uciok')) {
            worker.postMessage('isready');
          } else if (line.includes('readyok')) {
            clearTimeout(timeout);
            this.isReady = true;
            worker.removeEventListener('message', onInitMessage);
            resolve();
          }
        };

        worker.addEventListener('message', onInitMessage);
        worker.addEventListener('error', (err) => {
          clearTimeout(timeout);
          reject(err);
        });

        worker.postMessage('uci');
      } catch (err) {
        reject(err);
      }
    });

    try {
      await this.initPromise;
      return true;
    } catch {
      this.terminate();
      return false;
    }
  }

  stop(): void {
    if (this.worker) {
      this.worker.postMessage('stop');
    }
    if (this.currentReject) {
      this.currentReject(new Error('Cancelled'));
      this.currentReject = null;
    }
  }

  terminate(): void {
    this.stop();
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
    }
    this.isReady = false;
    this.initPromise = null;
  }

  async getBestMove(fen: string, difficulty: DifficultyLevel): Promise<string> {
    const ready = await this.ensureReady();
    if (!ready || !this.worker) {
      return fallbackBestMove(fen, difficulty);
    }

    const cfg = DIFFICULTY_CONFIG[difficulty];
    const worker = this.worker;

    return new Promise<string>((resolve) => {
      const pvLines = new Map<number, string>();
      let settled = false;

      const cleanup = () => {
        worker.removeEventListener('message', onMessage);
        this.currentReject = null;
      };

      const finishWithFallback = () => {
        if (settled) return;
        settled = true;
        cleanup();
        resolve(fallbackBestMove(fen, difficulty));
      };

      const timeout = setTimeout(() => {
        worker.postMessage('stop');
        finishWithFallback();
      }, cfg.moveTimeMs + 2500);

      this.currentReject = () => {
        if (settled) return;
        settled = true;
        clearTimeout(timeout);
        cleanup();
        resolve('');
      };

      const onMessage = (event: MessageEvent<string>) => {
        const line = String(event.data || '');

        if (line.startsWith('info ') && line.includes(' pv ')) {
          const multiPvMatch = line.match(/multipv (\d+)/);
          const pvIdx = multiPvMatch ? Number(multiPvMatch[1]) : 1;
          const pvMatch = line.match(/ pv ([a-h][1-8][a-h][1-8][qrbn]?)/);
          if (pvMatch) {
            pvLines.set(pvIdx, pvMatch[1]);
          }
        }

        if (line.startsWith('bestmove ')) {
          if (settled) return;
          settled = true;
          clearTimeout(timeout);
          cleanup();

          const parts = line.split(/\s+/);
          const engineBest = parts[1];

          if (cfg.multiPv > 1 && pvLines.size > 1) {
            const roll = Math.random();
            let cumulative = 0;
            for (let i = 0; i < cfg.blunderWeights.length; i++) {
              cumulative += cfg.blunderWeights[i];
              const candidate = pvLines.get(i + 1);
              if (roll <= cumulative && candidate) {
                resolve(candidate);
                return;
              }
            }
          }

          if (engineBest && engineBest !== '(none)') {
            resolve(engineBest);
          } else {
            resolve(fallbackBestMove(fen, difficulty));
          }
        }
      };

      worker.addEventListener('message', onMessage);
      worker.postMessage(`setoption name Skill Level value ${cfg.skillLevel}`);
      worker.postMessage(`setoption name MultiPV value ${cfg.multiPv}`);
      worker.postMessage(`position fen ${fen}`);
      worker.postMessage(`go depth ${cfg.depth} movetime ${cfg.moveTimeMs}`);
    });
  }
}
