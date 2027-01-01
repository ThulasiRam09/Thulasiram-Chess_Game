import crypto from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import {
  createUser,
  findOAuthAccount,
  findUserByEmail,
  findUserByEmailOrUsername,
  findUserByUsername,
  generateUniqueUsername,
  getPublicUserById,
  linkOAuthAccount,
} from '../models/userModel.js';
import { signToken, type AuthenticatedRequest } from '../middleware/auth.js';
import { ApiError } from '../middleware/errorHandler.js';
import {
  buildSignInAlertEmail,
  buildWelcomeEmail,
  isEmailConfigured,
  resolveEmailProvider,
  sendEmailAsync,
  sendEmailWithTimeout,
} from '../services/emailService.js';
import {
  consumeLoginExchangeCode,
  consumeOAuthState,
  createGoogleAuthorizationUrl,
  createLoginExchangeCode,
  exchangeGoogleAuthCode,
  isGoogleOAuthConfigured,
  resolveFrontendUrl,
} from '../services/googleOAuthService.js';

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
      authProvider: 'local',
    });

    const frontendUrl = resolveFrontendUrl(req);
    const welcomeMail = buildWelcomeEmail({
      displayName: user.fullName || user.username,
      username: user.username,
      frontendUrl,
    });
    const emailSent = await sendEmailWithTimeout({
      to: user.email,
      subject: welcomeMail.subject,
      html: welcomeMail.html,
      templateType: 'WELCOME',
    });

    const onboardingMessage = `Welcome to Chess Arena, ${user.username}! Your account is ready — customize your board, challenge Stockfish AI, or play with friends.`;

    const token = signToken({
      userId: user.id,
      username: user.username,
      email: user.email,
    });

    res.status(201).json({
      token,
      user,
      onboardingMessage,
      emailConfigured: isEmailConfigured(),
      emailSent,
    });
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
    const token = signToken({
      userId: user.id,
      username: user.username,
      email: user.email,
    });
    res.json({ user, token });
  } catch (err) {
    next(err);
  }
}

export function getProviders(_req: Request, res: Response): void {
  res.json({
    google: {
      configured: isGoogleOAuthConfigured(),
      authorizationUrl: '/api/auth/google',
    },
    email: {
      configured: isEmailConfigured(),
      provider: resolveEmailProvider(),
    },
  });
}

export function startGoogleOAuth(req: Request, res: Response): void {
  const frontendUrl = resolveFrontendUrl(req);
  if (!isGoogleOAuthConfigured()) {
    res.redirect(`${frontendUrl}/login?oauthError=not_configured`);
    return;
  }
  const authUrl = createGoogleAuthorizationUrl(req);
  res.redirect(authUrl);
}

export async function handleGoogleOAuthCallback(req: Request, res: Response): Promise<void> {
  const fallbackFrontend = resolveFrontendUrl(req);
  const errorParam = String(req.query.error || '').trim();
  const code = String(req.query.code || '').trim();
  const state = String(req.query.state || '').trim();

  if (errorParam) {
    const mapped =
      errorParam === 'access_denied'
        ? 'access_denied'
        : errorParam === 'invalid_client'
          ? 'invalid_client'
          : errorParam === 'redirect_uri_mismatch'
            ? 'redirect_mismatch'
            : 'oauth_failed';
    res.redirect(`${fallbackFrontend}/login?oauthError=${encodeURIComponent(mapped)}`);
    return;
  }

  const stateData = consumeOAuthState(state);
  if (!stateData) {
    res.redirect(`${fallbackFrontend}/login?oauthError=state_expired`);
    return;
  }

  const frontendUrl = stateData.frontendUrl || fallbackFrontend;

  if (!code) {
    res.redirect(`${frontendUrl}/login?oauthError=invalid_response`);
    return;
  }

  try {
    const profile = await exchangeGoogleAuthCode(code, stateData.callbackUrl);
    if (!profile.sub || !profile.email) {
      res.redirect(`${frontendUrl}/login?oauthError=missing_identity`);
      return;
    }
    if (!profile.emailVerified) {
      res.redirect(`${frontendUrl}/login?oauthError=unverified_email`);
      return;
    }

    let userId: string | null = null;
    let isNewUser = false;

    const existingLink = await findOAuthAccount('GOOGLE', profile.sub);
    if (existingLink) {
      userId = existingLink.user_id;
    } else {
      const existingUser = await findUserByEmail(profile.email);
      if (existingUser) {
        userId = existingUser.id;
        await linkOAuthAccount({
          userId: existingUser.id,
          provider: 'GOOGLE',
          providerSubject: profile.sub,
          email: profile.email,
          emailVerified: true,
        });
      } else {
        const username = await generateUniqueUsername(profile.name, profile.email);
        const randomPasswordHash = await bcrypt.hash(crypto.randomBytes(24).toString('hex'), 10);
        const created = await createUser({
          fullName: profile.name || username,
          username,
          email: profile.email,
          passwordHash: randomPasswordHash,
          profilePicture: profile.picture || 'knight-violet',
          authProvider: 'google',
        });
        await linkOAuthAccount({
          userId: created.id,
          provider: 'GOOGLE',
          providerSubject: profile.sub,
          email: profile.email,
          emailVerified: true,
        });
        userId = created.id;
        isNewUser = true;
      }
    }

    const user = await getPublicUserById(userId);
    if (!user) {
      res.redirect(`${frontendUrl}/login?oauthError=oauth_failed`);
      return;
    }

    let emailSent = false;
    if (isNewUser) {
      const welcomeMail = buildWelcomeEmail({
        displayName: user.fullName || user.username,
        username: user.username,
        frontendUrl,
      });
      emailSent = await sendEmailWithTimeout(
        {
          to: user.email,
          subject: welcomeMail.subject,
          html: welcomeMail.html,
          templateType: 'WELCOME',
        },
        4500
      );
    } else {
      const signInMail = buildSignInAlertEmail({
        displayName: user.fullName || user.username,
        methodLabel: 'Google',
        frontendUrl,
      });
      sendEmailAsync({
        to: user.email,
        subject: signInMail.subject,
        html: signInMail.html,
        templateType: 'SIGN_IN',
      });
    }

    const onboardingMessage = isNewUser
      ? `Welcome to Chess Arena, ${user.username}! Your Google account is connected — customize your board, challenge Stockfish AI, or invite friends to a match.`
      : `Welcome back, ${user.username}! Signed in securely with Google.`;

    const exchangeCode = createLoginExchangeCode({
      userId: user.id,
      isNewUser,
      authMethod: 'google',
      onboardingMessage,
      emailSent,
      nextPath: stateData.nextPath,
    });

    res.redirect(`${frontendUrl}/auth/oauth2/callback?code=${encodeURIComponent(exchangeCode)}`);
  } catch (err) {
    console.error('[Google OAuth callback error]', err);
    res.redirect(`${frontendUrl}/login?oauthError=token_error`);
  }
}

export async function exchangeOAuthSuccess(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const code = String(req.query.code || '').trim();
    const entry = consumeLoginExchangeCode(code);
    if (!entry) {
      throw new ApiError(401, 'OAuth login session expired or already used. Please try again.');
    }

    const user = await getPublicUserById(entry.userId);
    if (!user) {
      throw new ApiError(404, 'User profile not found');
    }

    const token = signToken({
      userId: user.id,
      username: user.username,
      email: user.email,
    });

    res.json({
      token,
      user,
      isNewUser: entry.isNewUser,
      authMethod: entry.authMethod,
      onboardingMessage: entry.onboardingMessage,
      emailConfigured: isEmailConfigured(),
      emailSent: entry.emailSent,
      nextPath: entry.nextPath,
    });
  } catch (err) {
    next(err);
  }
}
