import { db, type DbRow } from '../config/db.js';
import { calculateEloChange } from '../utils/elo.js';
import { generateId } from '../utils/roomCode.js';

export interface UserRecord extends DbRow {
  id: string;
  full_name: string;
  username: string;
  email: string;
  password_hash: string;
  profile_picture: string;
  bio: string;
  auth_provider?: string;
  rating: number;
  current_streak: number;
  best_streak: number;
  created_at: string;
}

export interface UserPreferencesRecord {
  boardTheme: string;
  pieceTheme: string;
  customColors: {
    lightSquare?: string;
    darkSquare?: string;
    lightPiece?: string;
    darkPiece?: string;
  };
  soundEnabled: boolean;
  animationsEnabled: boolean;
  defaultTimeControl: string;
  preferredOrientation: 'white' | 'black';
}

export interface PublicUser {
  id: string;
  fullName: string;
  username: string;
  email: string;
  profilePicture: string;
  bio: string;
  authProvider?: string;
  rating: number;
  currentStreak: number;
  bestStreak: number;
  createdAt: string;
  preferences?: UserPreferencesRecord;
  stats: {
    totalGames: number;
    wins: number;
    losses: number;
    draws: number;
    winPercentage: number;
  };
}

export async function findUserByEmail(email: string): Promise<UserRecord | null> {
  return db.queryOne<UserRecord>('SELECT * FROM users WHERE LOWER(email) = LOWER($1)', [email]);
}

export async function findUserByEmailOrUsername(identifier: string): Promise<UserRecord | null> {
  return db.queryOne<UserRecord>(
    'SELECT * FROM users WHERE LOWER(email) = LOWER($1) OR LOWER(username) = LOWER($1)',
    [identifier]
  );
}

export async function findUserByUsername(username: string): Promise<UserRecord | null> {
  return db.queryOne<UserRecord>('SELECT * FROM users WHERE LOWER(username) = LOWER($1)', [username]);
}

export async function findUserById(id: string): Promise<UserRecord | null> {
  return db.queryOne<UserRecord>('SELECT * FROM users WHERE id = $1', [id]);
}

export async function getUserPreferences(userId: string): Promise<UserPreferencesRecord> {
  const row = await db.queryOne<{
    board_theme: string;
    piece_theme: string;
    custom_colors_json: string;
    sound_enabled: number;
    animations_enabled: number;
    default_time_control: string;
    preferred_orientation: string;
  }>('SELECT * FROM user_preferences WHERE user_id = $1', [userId]);

  if (!row) {
    return {
      boardTheme: 'ocean',
      pieceTheme: 'ivory-charcoal',
      customColors: {},
      soundEnabled: true,
      animationsEnabled: true,
      defaultTimeControl: '10+0',
      preferredOrientation: 'white',
    };
  }

  let customColors = {};
  try {
    customColors = JSON.parse(row.custom_colors_json || '{}');
  } catch {
    customColors = {};
  }

  return {
    boardTheme: row.board_theme || 'ocean',
    pieceTheme: row.piece_theme || 'ivory-charcoal',
    customColors,
    soundEnabled: Boolean(row.sound_enabled),
    animationsEnabled: Boolean(row.animations_enabled),
    defaultTimeControl: row.default_time_control || '10+0',
    preferredOrientation: row.preferred_orientation === 'black' ? 'black' : 'white',
  };
}

export async function saveUserPreferences(
  userId: string,
  prefs: Partial<UserPreferencesRecord>
): Promise<UserPreferencesRecord> {
  const current = await getUserPreferences(userId);
  const merged: UserPreferencesRecord = {
    boardTheme: prefs.boardTheme || current.boardTheme,
    pieceTheme: prefs.pieceTheme || current.pieceTheme,
    customColors: prefs.customColors ?? current.customColors,
    soundEnabled: prefs.soundEnabled ?? current.soundEnabled,
    animationsEnabled: prefs.animationsEnabled ?? current.animationsEnabled,
    defaultTimeControl: prefs.defaultTimeControl || current.defaultTimeControl,
    preferredOrientation:
      prefs.preferredOrientation === 'black' || prefs.preferredOrientation === 'white'
        ? prefs.preferredOrientation
        : current.preferredOrientation,
  };

  const existing = await db.queryOne<{ user_id: string }>(
    'SELECT user_id FROM user_preferences WHERE user_id = $1',
    [userId]
  );

  if (existing) {
    await db.execute(
      `UPDATE user_preferences
       SET board_theme = $1, piece_theme = $2, custom_colors_json = $3,
           sound_enabled = $4, animations_enabled = $5, default_time_control = $6,
           preferred_orientation = $7, updated_at = $8
       WHERE user_id = $9`,
      [
        merged.boardTheme,
        merged.pieceTheme,
        JSON.stringify(merged.customColors),
        merged.soundEnabled ? 1 : 0,
        merged.animationsEnabled ? 1 : 0,
        merged.defaultTimeControl,
        merged.preferredOrientation,
        new Date().toISOString(),
        userId,
      ]
    );
  } else {
    await db.execute(
      `INSERT INTO user_preferences
       (user_id, board_theme, piece_theme, custom_colors_json, sound_enabled, animations_enabled, default_time_control, preferred_orientation)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [
        userId,
        merged.boardTheme,
        merged.pieceTheme,
        JSON.stringify(merged.customColors),
        merged.soundEnabled ? 1 : 0,
        merged.animationsEnabled ? 1 : 0,
        merged.defaultTimeControl,
        merged.preferredOrientation,
      ]
    );
  }

  return merged;
}

export async function createUser(data: {
  fullName?: string;
  username: string;
  email: string;
  passwordHash: string;
  profilePicture?: string;
  authProvider?: 'local' | 'google';
}): Promise<PublicUser> {
  const userId = generateId();
  const statsId = generateId();
  const avatar = data.profilePicture || 'knight-violet';
  const authProvider = data.authProvider || 'local';

  await db.execute(
    `INSERT INTO users (id, full_name, username, email, password_hash, profile_picture, bio, auth_provider, rating, current_streak, best_streak)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
    [
      userId,
      (data.fullName || '').trim(),
      data.username,
      data.email.toLowerCase(),
      data.passwordHash,
      avatar,
      '',
      authProvider,
      1200,
      0,
      0,
    ]
  );

  await db.execute(
    `INSERT INTO game_statistics (id, user_id, total_games, wins, losses, draws, rating)
     VALUES ($1, $2, 0, 0, 0, 0, 1200)`,
    [statsId, userId]
  );

  const profile = await getPublicUserById(userId);
  if (!profile) throw new Error('Failed to load created user');
  return profile;
}

export async function getPublicUserById(userId: string): Promise<PublicUser | null> {
  const row = await db.queryOne<
    UserRecord & {
      total_games: number | null;
      wins: number | null;
      losses: number | null;
      draws: number | null;
    }
  >(
    `SELECT u.*, gs.total_games, gs.wins, gs.losses, gs.draws
     FROM users u
     LEFT JOIN game_statistics gs ON gs.user_id = u.id
     WHERE u.id = $1`,
    [userId]
  );

  if (!row) return null;

  const totalGames = Number(row.total_games ?? 0);
  const wins = Number(row.wins ?? 0);
  const losses = Number(row.losses ?? 0);
  const draws = Number(row.draws ?? 0);
  const winPercentage = totalGames > 0 ? Math.round((wins / totalGames) * 1000) / 10 : 0;

  const preferences = await getUserPreferences(userId);

  return {
    id: row.id,
    fullName: row.full_name || '',
    username: row.username,
    email: row.email,
    profilePicture: row.profile_picture,
    bio: row.bio || '',
    authProvider: row.auth_provider || 'local',
    rating: Number(row.rating),
    currentStreak: Number(row.current_streak ?? 0),
    bestStreak: Number(row.best_streak ?? 0),
    createdAt: String(row.created_at),
    preferences,
    stats: {
      totalGames,
      wins,
      losses,
      draws,
      winPercentage,
    },
  };
}

export async function updateUserProfile(
  userId: string,
  updates: { username?: string; profilePicture?: string; bio?: string }
): Promise<PublicUser | null> {
  const existing = await findUserById(userId);
  if (!existing) return null;

  const nextUsername = updates.username?.trim() || existing.username;
  const nextAvatar = updates.profilePicture !== undefined ? updates.profilePicture : existing.profile_picture;
  const nextBio = updates.bio !== undefined ? updates.bio.trim().slice(0, 240) : existing.bio;

  await db.execute(
    `UPDATE users SET username = $1, profile_picture = $2, bio = $3 WHERE id = $4`,
    [nextUsername, nextAvatar, nextBio, userId]
  );

  return getPublicUserById(userId);
}

export async function updateUserStatsAfterMatch(params: {
  userId: string;
  outcome: 'win' | 'loss' | 'draw';
  opponentRating: number;
}): Promise<{ newRating: number; ratingDelta: number }> {
  const user = await findUserById(params.userId);
  if (!user) return { newRating: 1200, ratingDelta: 0 };

  const currentRating = Number(user.rating);
  const score = params.outcome === 'win' ? 1 : params.outcome === 'draw' ? 0.5 : 0;
  const delta = calculateEloChange(currentRating, params.opponentRating, score);
  const newRating = Math.max(100, currentRating + delta);

  const nextStreak = params.outcome === 'win' ? Number(user.current_streak) + 1 : 0;
  const nextBestStreak = Math.max(Number(user.best_streak), nextStreak);

  await db.execute(
    `UPDATE users SET rating = $1, current_streak = $2, best_streak = $3 WHERE id = $4`,
    [newRating, nextStreak, nextBestStreak, params.userId]
  );

  const winInc = params.outcome === 'win' ? 1 : 0;
  const lossInc = params.outcome === 'loss' ? 1 : 0;
  const drawInc = params.outcome === 'draw' ? 1 : 0;

  const existingStats = await db.queryOne<{ id: string }>(
    `SELECT id FROM game_statistics WHERE user_id = $1`,
    [params.userId]
  );

  if (!existingStats) {
    await db.execute(
      `INSERT INTO game_statistics (id, user_id, total_games, wins, losses, draws, rating)
       VALUES ($1, $2, 0, 0, 0, 0, $3)`,
      [generateId(), params.userId, currentRating]
    );
  }

  await db.execute(
    `UPDATE game_statistics
     SET total_games = total_games + 1,
         wins = wins + $1,
         losses = losses + $2,
         draws = draws + $3,
         rating = $4
     WHERE user_id = $5`,
    [winInc, lossInc, drawInc, newRating, params.userId]
  );

  return { newRating, ratingDelta: delta };
}

export interface LeaderboardEntry {
  rank: number;
  userId: string;
  username: string;
  profilePicture: string;
  rating: number;
  totalGames: number;
  wins: number;
  losses: number;
  draws: number;
  winPercentage: number;
}

export async function getLeaderboard(period: 'daily' | 'weekly' | 'all-time'): Promise<LeaderboardEntry[]> {
  if (period === 'all-time') {
    const rows = await db.query<{
      id: string;
      username: string;
      profile_picture: string;
      rating: number;
      total_games: number;
      wins: number;
      losses: number;
      draws: number;
    }>(
      `SELECT u.id, u.username, u.profile_picture, u.rating,
              COALESCE(gs.total_games, 0) AS total_games,
              COALESCE(gs.wins, 0) AS wins,
              COALESCE(gs.losses, 0) AS losses,
              COALESCE(gs.draws, 0) AS draws
       FROM users u
       LEFT JOIN game_statistics gs ON gs.user_id = u.id
       ORDER BY u.rating DESC, COALESCE(gs.wins, 0) DESC, u.created_at ASC
       LIMIT 50`
    );

    return rows.map((row, idx) => {
      const total = Number(row.total_games);
      const wins = Number(row.wins);
      return {
        rank: idx + 1,
        userId: row.id,
        username: row.username,
        profilePicture: row.profile_picture,
        rating: Number(row.rating),
        totalGames: total,
        wins,
        losses: Number(row.losses),
        draws: Number(row.draws),
        winPercentage: total > 0 ? Math.round((wins / total) * 1000) / 10 : 0,
      };
    });
  }

  const days = period === 'daily' ? 1 : 7;
  const cutoffIso = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();

  const recentGames = await db.query<{
    white_player_id: string | null;
    black_player_id: string | null;
    winner: string | null;
  }>(
    `SELECT white_player_id, black_player_id, winner
     FROM games
     WHERE status = 'completed' AND completed_at >= $1`,
    [cutoffIso]
  );

  const userAgg = new Map<string, { games: number; wins: number; losses: number; draws: number }>();

  for (const g of recentGames) {
    const players: Array<{ id: string | null; side: 'white' | 'black' }> = [
      { id: g.white_player_id, side: 'white' },
      { id: g.black_player_id, side: 'black' },
    ];
    for (const p of players) {
      if (!p.id) continue;
      const entry = userAgg.get(p.id) || { games: 0, wins: 0, losses: 0, draws: 0 };
      entry.games += 1;
      if (g.winner === p.side) entry.wins += 1;
      else if (g.winner === 'draw') entry.draws += 1;
      else entry.losses += 1;
      userAgg.set(p.id, entry);
    }
  }

  if (userAgg.size === 0) return [];

  const users = await db.query<{
    id: string;
    username: string;
    profile_picture: string;
    rating: number;
  }>(`SELECT id, username, profile_picture, rating FROM users`);

  const entries: LeaderboardEntry[] = [];
  for (const u of users) {
    const agg = userAgg.get(u.id);
    if (!agg) continue;
    entries.push({
      rank: 0,
      userId: u.id,
      username: u.username,
      profilePicture: u.profile_picture,
      rating: Number(u.rating),
      totalGames: agg.games,
      wins: agg.wins,
      losses: agg.losses,
      draws: agg.draws,
      winPercentage: agg.games > 0 ? Math.round((agg.wins / agg.games) * 1000) / 10 : 0,
    });
  }

  entries.sort((a, b) => b.wins - a.wins || b.rating - a.rating);
  return entries.slice(0, 50).map((e, idx) => ({ ...e, rank: idx + 1 }));
}

export async function findOAuthAccount(
  provider: string,
  providerSubject: string
): Promise<{ user_id: string; email: string } | null> {
  return db.queryOne<{ user_id: string; email: string }>(
    `SELECT user_id, email FROM oauth_accounts WHERE UPPER(provider) = UPPER($1) AND provider_subject = $2`,
    [provider, providerSubject]
  );
}

export async function linkOAuthAccount(params: {
  userId: string;
  provider: string;
  providerSubject: string;
  email: string;
  emailVerified: boolean;
}): Promise<void> {
  const existing = await findOAuthAccount(params.provider, params.providerSubject);
  if (existing) return;

  await db.execute(
    `INSERT INTO oauth_accounts (id, user_id, provider, provider_subject, email, email_verified)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [
      generateId(),
      params.userId,
      params.provider.toUpperCase(),
      params.providerSubject,
      params.email.toLowerCase(),
      params.emailVerified ? 1 : 0,
    ]
  );
}

export async function generateUniqueUsername(seedName: string, email: string): Promise<string> {
  const rawSeed = seedName.trim() || email.split('@')[0] || 'player';
  let base = rawSeed.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 20);
  if (base.length < 3) base = `player${base}`;

  let candidate = base.slice(0, 24);
  let suffix = 1;
  while (await findUserByUsername(candidate)) {
    const tail = String(suffix++);
    candidate = `${base.slice(0, 24 - tail.length)}${tail}`;
  }
  return candidate;
}

export async function recordEmailDeliveryEvent(params: {
  recipient: string;
  templateType: string;
  provider: string;
  status: string;
  errorMessage?: string | null;
}): Promise<void> {
  try {
    await db.execute(
      `INSERT INTO email_delivery_events (id, recipient, template_type, provider, status, error_message)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [
        generateId(),
        params.recipient.toLowerCase(),
        params.templateType,
        params.provider,
        params.status,
        params.errorMessage ? params.errorMessage.slice(0, 500) : null,
      ]
    );
  } catch (err) {
    console.warn('[Email] Could not persist email delivery event:', err);
  }
}

export async function getUserMatchHistory(userId: string) {
  const rows = await db.query<{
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
  }>(
    `SELECT id, white_player_id, black_player_id, white_name, black_name, game_mode, difficulty,
            time_control, current_fen, pgn, winner, result_reason, total_moves, duration_seconds, completed_at, created_at
     FROM games
     WHERE status = 'completed' AND (white_player_id = $1 OR black_player_id = $2)
     ORDER BY COALESCE(completed_at, created_at) DESC
     LIMIT 50`,
    [userId, userId]
  );

  return rows.map((row) => {
    const playedAsWhite = row.white_player_id === userId;
    const opponent = playedAsWhite ? row.black_name : row.white_name;
    let result: 'win' | 'loss' | 'draw' = 'draw';
    if (row.winner === 'draw') {
      result = 'draw';
    } else if (
      (playedAsWhite && row.winner === 'white') ||
      (!playedAsWhite && row.winner === 'black')
    ) {
      result = 'win';
    } else {
      result = 'loss';
    }

    return {
      id: row.id,
      opponent,
      playedAs: playedAsWhite ? 'white' : 'black',
      result,
      resultReason: row.result_reason || '',
      gameMode: row.game_mode,
      difficulty: row.difficulty,
      timeControl: row.time_control,
      totalMoves: Number(row.total_moves),
      durationSeconds: Number(row.duration_seconds),
      finalFen: row.current_fen || '',
      pgn: row.pgn || '',
      date: row.completed_at || row.created_at,
    };
  });
}
