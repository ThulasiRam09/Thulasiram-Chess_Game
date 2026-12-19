import type { Request, Response, NextFunction } from 'express';
import {
  findUserByUsername,
  getLeaderboard,
  getPublicUserById,
  getUserMatchHistory,
  getUserPreferences,
  saveUserPreferences,
  updateUserProfile,
  type UserPreferencesRecord,
} from '../models/userModel.js';
import type { AuthenticatedRequest } from '../middleware/auth.js';
import { ApiError } from '../middleware/errorHandler.js';

export async function getProfile(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new ApiError(401, 'Authentication required');
    const user = await getPublicUserById(req.user.userId);
    if (!user) throw new ApiError(404, 'User not found');

    const history = await getUserMatchHistory(req.user.userId);
    res.json({ user, history });
  } catch (err) {
    next(err);
  }
}

export async function editProfile(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new ApiError(401, 'Authentication required');
    const { username, profilePicture, bio } = req.body as {
      username?: string;
      profilePicture?: string;
      bio?: string;
    };

    if (username !== undefined) {
      const clean = username.trim();
      if (clean.length < 3 || clean.length > 24 || !/^[a-zA-Z0-9_-]+$/.test(clean)) {
        throw new ApiError(
          400,
          'Username must be 3-24 characters using letters, numbers, underscores, or hyphens'
        );
      }
      const existing = await findUserByUsername(clean);
      if (existing && existing.id !== req.user.userId) {
        throw new ApiError(409, 'This username is already taken');
      }
    }

    const updated = await updateUserProfile(req.user.userId, {
      username,
      profilePicture,
      bio,
    });
    if (!updated) throw new ApiError(404, 'User not found');

    res.json({ user: updated });
  } catch (err) {
    next(err);
  }
}

export async function fetchLeaderboard(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const rawPeriod = String(req.query.period || 'all-time');
    const period =
      rawPeriod === 'daily' || rawPeriod === 'weekly' || rawPeriod === 'all-time'
        ? rawPeriod
        : 'all-time';

    const entries = await getLeaderboard(period);
    res.json({ period, entries });
  } catch (err) {
    next(err);
  }
}

export async function getPreferences(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new ApiError(401, 'Authentication required');
    const preferences = await getUserPreferences(req.user.userId);
    res.json({ preferences });
  } catch (err) {
    next(err);
  }
}

export async function updatePreferences(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new ApiError(401, 'Authentication required');
    const body = req.body as Partial<UserPreferencesRecord>;
    const preferences = await saveUserPreferences(req.user.userId, body);
    res.json({ preferences });
  } catch (err) {
    next(err);
  }
}
