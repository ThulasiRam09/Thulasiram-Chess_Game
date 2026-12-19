/**
 * Standard Elo rating calculation for chess matches.
 */
export function calculateEloChange(
  playerRating: number,
  opponentRating: number,
  score: 1 | 0.5 | 0,
  kFactor = 32
): number {
  const expectedScore = 1 / (1 + Math.pow(10, (opponentRating - playerRating) / 400));
  return Math.round(kFactor * (score - expectedScore));
}

export const AI_RATINGS: Record<string, number> = {
  beginner: 650,
  easy: 950,
  medium: 1350,
  hard: 1750,
  expert: 2200,
};
