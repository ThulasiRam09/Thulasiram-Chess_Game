import type { Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import {
  createUser,
  findUserByEmail,
  findUserByEmailOrUsername,
  findUserByUsername,
  getPublicUserById,
} from '../models/userModel.js';
import { signToken, type AuthenticatedRequest } from '../middleware/auth.js';
import { ApiError } from '../middleware/errorHandler.js';

export async function register(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { fullName, username, email, password, profilePicture } = req.body as {
      fullName?: string;
      username?: string;
      email?: string;
      password?: string;
      profilePicture?: string;
    };

    const cleanFullName = (fullName || '').trim();
    const cleanUsername = (username || '').trim();
    const cleanEmail = (email || '').trim().toLowerCase();

    if (!cleanUsername || cleanUsername.length < 3 || cleanUsername.length > 24) {
      throw new ApiError(400, 'Username must be between 3 and 24 characters');
    }
    if (!/^[a-zA-Z0-9_-]+$/.test(cleanUsername)) {
      throw new ApiError(400, 'Username may only contain letters, numbers, underscores, and hyphens');
    }
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      throw new ApiError(400, 'Please provide a valid email address');
    }
    if (!password || password.length < 6) {
      throw new ApiError(400, 'Password must be at least 6 characters long');
    }

    const existingEmail = await findUserByEmail(cleanEmail);
    if (existingEmail) {
      throw new ApiError(409, 'An account with this email already exists');
    }

    const existingUsername = await findUserByUsername(cleanUsername);
    if (existingUsername) {
      throw new ApiError(409, 'This username is already taken');
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await createUser({
      fullName: cleanFullName,
      username: cleanUsername,
      email: cleanEmail,
      passwordHash,
      profilePicture,
    });

    const token = signToken({
      userId: user.id,
      username: user.username,
      email: user.email,
    });

    res.status(201).json({ token, user });
  } catch (err) {
    next(err);
  }
}

export async function login(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { email, identifier, password } = req.body as {
      email?: string;
      identifier?: string;
      password?: string;
    };
    const cleanIdentifier = (identifier || email || '').trim();

    if (!cleanIdentifier || !password) {
      throw new ApiError(400, 'Email/username and password are required');
    }

    const userRecord = await findUserByEmailOrUsername(cleanIdentifier);
    if (!userRecord) {
      throw new ApiError(401, 'Invalid email/username or password');
    }

    const isMatch = await bcrypt.compare(password, userRecord.password_hash);
    if (!isMatch) {
      throw new ApiError(401, 'Invalid email/username or password');
    }

    const user = await getPublicUserById(userRecord.id);
    if (!user) {
      throw new ApiError(404, 'User profile not found');
    }

    const token = signToken({
      userId: user.id,
      username: user.username,
      email: user.email,
    });

    res.json({ token, user });
  } catch (err) {
    next(err);
  }
}

export async function me(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new ApiError(401, 'Authentication required');
    }
    const user = await getPublicUserById(req.user.userId);
    if (!user) {
      throw new ApiError(404, 'User not found');
    }
    res.json({ user });
  } catch (err) {
    next(err);
  }
}
