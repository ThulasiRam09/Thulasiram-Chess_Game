import { db } from '../config/db.js';
import { generateId } from '../utils/roomCode.js';

export async function createGameRecord(params: {
  id?: string;
  roomCode?: string | null;
  whitePlayerId?: string | null;
  blackPlayerId?: string | null;
  whiteName: string;
  blackName: string;
  gameMode: 'computer' | 'friend';
  difficulty?: string | null;
  timeControl: string;
  currentFen: string;
  status: 'waiting' | 'active' | 'completed';
}): Promise<string> {
  const id = params.id || generateId();
  await db.execute(
    `INSERT INTO games (id, room_code, white_player_id, black_player_id, white_name, black_name, game_mode, difficulty, time_control, current_fen, status)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
    [
      id,
      params.roomCode ?? null,
      params.whitePlayerId ?? null,
      params.blackPlayerId ?? null,
      params.whiteName,
      params.blackName,
      params.gameMode,
      params.difficulty ?? null,
      params.timeControl,
      params.currentFen,
      params.status,
    ]
  );
  return id;
}

export async function updateGamePlayersAndStatus(params: {
  gameId: string;
  whitePlayerId?: string | null;
  blackPlayerId?: string | null;
  whiteName: string;
  blackName: string;
  status: 'waiting' | 'active' | 'completed';
}): Promise<void> {
  await db.execute(
    `UPDATE games
     SET white_player_id = $1, black_player_id = $2, white_name = $3, black_name = $4, status = $5
     WHERE id = $6`,
    [
      params.whitePlayerId ?? null,
      params.blackPlayerId ?? null,
      params.whiteName,
      params.blackName,
      params.status,
      params.gameId,
    ]
  );
}

export async function saveMoveRecord(params: {
  gameId: string;
  playerId?: string | null;
  moveNumber: number;
  fromSquare: string;
  toSquare: string;
  san: string;
  fenAfterMove: string;
  pgn: string;
}): Promise<void> {
  const moveId = generateId();
  await db.execute(
    `INSERT INTO moves (id, game_id, player_id, move_number, from_square, to_square, san, fen_after_move)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
    [
      moveId,
      params.gameId,
      params.playerId ?? null,
      params.moveNumber,
      params.fromSquare,
      params.toSquare,
      params.san,
      params.fenAfterMove,
    ]
  );

  await db.execute(
    `UPDATE games SET current_fen = $1, pgn = $2, total_moves = $3 WHERE id = $4`,
    [params.fenAfterMove, params.pgn, params.moveNumber, params.gameId]
  );
}

export async function saveMovesBatch(params: {
  gameId: string;
  moves: Array<{
    moveNumber: number;
    fromSquare: string;
    toSquare: string;
    san: string;
    fenAfterMove: string;
  }>;
}): Promise<void> {
  for (const m of params.moves) {
    await db.execute(
      `INSERT INTO moves (id, game_id, player_id, move_number, from_square, to_square, san, fen_after_move)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [
        generateId(),
        params.gameId,
        null,
        m.moveNumber,
        m.fromSquare,
        m.toSquare,
        m.san,
        m.fenAfterMove,
      ]
    );
  }
}

export async function deleteMovesAfter(params: {
  gameId: string;
  remainingMoveCount: number;
  currentFen: string;
  pgn: string;
}): Promise<void> {
  await db.execute(
    `DELETE FROM moves WHERE game_id = $1 AND move_number > $2`,
    [params.gameId, params.remainingMoveCount]
  );

  await db.execute(
    `UPDATE games SET current_fen = $1, pgn = $2, total_moves = $3 WHERE id = $4`,
    [params.currentFen, params.pgn, params.remainingMoveCount, params.gameId]
  );
}

export async function completeGameRecord(params: {
  gameId: string;
  winner: 'white' | 'black' | 'draw';
  resultReason: string;
  totalMoves: number;
  durationSeconds: number;
  finalFen: string;
  pgn: string;
}): Promise<void> {
  await db.execute(
    `UPDATE games
     SET status = 'completed',
         winner = $1,
         result_reason = $2,
         total_moves = $3,
         duration_seconds = $4,
         current_fen = $5,
         pgn = $6,
         completed_at = $7
     WHERE id = $8`,
    [
      params.winner,
      params.resultReason,
      params.totalMoves,
      params.durationSeconds,
      params.finalFen,
      params.pgn,
      new Date().toISOString(),
      params.gameId,
    ]
  );
}

export async function saveChatMessageRecord(params: {
  gameId: string;
  senderId?: string | null;
  senderName: string;
  message: string;
}): Promise<{ id: string; createdAt: string }> {
  const id = generateId();
  const createdAt = new Date().toISOString();
  await db.execute(
    `INSERT INTO chat_messages (id, game_id, sender_id, sender_name, message, created_at)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [id, params.gameId, params.senderId ?? null, params.senderName, params.message, createdAt]
  );
  return { id, createdAt };
}

export async function getGameDetailsById(gameId: string) {
  const game = await db.queryOne<{
    id: string;
    white_player_id: string | null;
    black_player_id: string | null;
    white_name: string;
    black_name: string;
    game_mode: string;
    difficulty: string | null;
    time_control: string;
    current_fen: string;
    pgn: string;
    winner: string | null;
    result_reason: string | null;
    total_moves: number;
    duration_seconds: number;
    completed_at: string | null;
    created_at: string;
  }>(`SELECT * FROM games WHERE id = $1`, [gameId]);

  if (!game) return null;

  const moves = await db.query<{
    move_number: number;
    from_square: string;
    to_square: string;
    san: string;
    fen_after_move: string;
  }>(
    `SELECT move_number, from_square, to_square, san, fen_after_move
     FROM moves WHERE game_id = $1 ORDER BY move_number ASC`,
    [gameId]
  );

  return {
    id: game.id,
    whitePlayerId: game.white_player_id,
    blackPlayerId: game.black_player_id,
    whiteName: game.white_name,
    blackName: game.black_name,
    gameMode: game.game_mode,
    difficulty: game.difficulty,
    timeControl: game.time_control,
    finalFen: game.current_fen,
    pgn: game.pgn || '',
    winner: game.winner,
    resultReason: game.result_reason || '',
    totalMoves: Number(game.total_moves),
    durationSeconds: Number(game.duration_seconds),
    date: game.completed_at || game.created_at,
    moves: moves.map((m) => ({
      moveNumber: Number(m.move_number),
      from: m.from_square,
      to: m.to_square,
      san: m.san,
      fen: m.fen_after_move,
    })),
  };
}

export async function getPlatformStats(activeSocketCount: number) {
  const totalGamesRow = await db.queryOne<{ cnt: number }>(
    `SELECT COUNT(*) AS cnt FROM games WHERE status = 'completed'`
  );
  const registeredRow = await db.queryOne<{ cnt: number }>(`SELECT COUNT(*) AS cnt FROM users`);
  const wonRow = await db.queryOne<{ cnt: number }>(
    `SELECT COUNT(*) AS cnt FROM games WHERE status = 'completed' AND winner IN ('white', 'black')`
  );

  return {
    totalGamesPlayed: Number(totalGamesRow?.cnt ?? 0),
    activePlayers: activeSocketCount,
    registeredPlayers: Number(registeredRow?.cnt ?? 0),
    totalMatchesWon: Number(wonRow?.cnt ?? 0),
  };
}
