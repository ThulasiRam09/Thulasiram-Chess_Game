export type PieceColor = 'w' | 'b';
export type PlayerSide = 'white' | 'black';
export type DifficultyLevel = 'beginner' | 'easy' | 'medium' | 'hard' | 'expert';
export type TimeControlKey = '1+0' | '3+0' | '10+0' | '30+0' | 'unlimited';

export type BoardThemeId =
  | 'classic'
  | 'ocean'
  | 'emerald'
  | 'sunset'
  | 'purple-dream'
  | 'midnight'
  | 'rose'
  | 'neon'
  | 'custom';

export type PieceThemeId =
  | 'ivory-charcoal'
  | 'gold-silver'
  | 'blue-white'
  | 'red-black'
  | 'purple-cyan'
  | 'emerald-ivory'
  | 'custom';

export interface CustomThemeColors {
  lightSquare: string;
  darkSquare: string;
  lightPiece: string;
  darkPiece: string;
}

export interface UserPreferences {
  boardTheme: BoardThemeId;
  pieceTheme: PieceThemeId;
  customColors: Partial<CustomThemeColors>;
  soundEnabled: boolean;
  animationsEnabled: boolean;
  defaultTimeControl: TimeControlKey;
  preferredOrientation: PlayerSide;
}

export interface UserStats {
  totalGames: number;
  wins: number;
  losses: number;
  draws: number;
  winPercentage: number;
}

export interface UserProfile {
  id: string;
  fullName?: string;
  username: string;
  email: string;
  profilePicture: string;
  bio: string;
  authProvider?: string;
  rating: number;
  currentStreak: number;
  bestStreak: number;
  createdAt: string;
  preferences?: UserPreferences;
  stats: UserStats;
}

export interface MatchHistoryItem {
  id: string;
  opponent: string;
  playedAs: PlayerSide;
  result: 'win' | 'loss' | 'draw';
  resultReason: string;
  gameMode: string;
  difficulty: string | null;
  timeControl: string;
  totalMoves: number;
  durationSeconds: number;
  finalFen?: string;
  pgn?: string;
  date: string;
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

export interface MoveRecord {
  moveNumber: number;
  from: string;
  to: string;
  san: string;
  fen: string;
  color: PieceColor;
}

export interface ChatMessage {
  id: string;
  senderName: string;
  senderSide: PlayerSide;
  message: string;
  createdAt: string;
}

export interface RoomPlayerInfo {
  name: string;
  rating: number;
  profilePicture: string;
  connected: boolean;
  undosRemaining?: number;
}

export interface MultiplayerGameState {
  gameId: string;
  roomCode: string;
  timeControl: TimeControlKey;
  status: 'waiting' | 'active' | 'completed';
  fen: string;
  pgn: string;
  turn: PlayerSide;
  inCheck: boolean;
  whiteTimeMs: number | null;
  blackTimeMs: number | null;
  white: RoomPlayerInfo | null;
  black: RoomPlayerInfo | null;
  moveHistory: MoveRecord[];
  messages: ChatMessage[];
  drawOfferFrom: PlayerSide | null;
  rematchRequestedBy: { white: boolean; black: boolean };
  winner: PlayerSide | 'draw' | null;
  resultReason: string | null;
  startedAt: number | null;
}

export interface PlatformStats {
  totalGamesPlayed: number;
  activePlayers: number;
  registeredPlayers: number;
  totalMatchesWon: number;
}
