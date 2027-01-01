import crypto from 'node:crypto';
import type { Request } from 'express';
import { env } from '../config/env.js';

interface StateEntry {
  callbackUrl: string;
  frontendUrl: string;
  nextPath: string;
  createdAt: number;
}

export interface ExchangeEntry {
  userId: string;
  isNewUser: boolean;
  authMethod: 'google';
  onboardingMessage: string;
  emailSent: boolean;
  nextPath: string;
  createdAt: number;
}

export function sanitizeNextPath(raw?: string): string {
  if (!raw) return '';
  const trimmed = raw.trim();
  return trimmed.startsWith('/') && !trimmed.startsWith('//') ? trimmed : '';
}

export interface GoogleUserInfo {
  sub: string;
  email: string;
  emailVerified: boolean;
  name: string;
  picture: string;
}

const STATE_TTL_MS = 10 * 60 * 1000;
const EXCHANGE_TTL_MS = 2 * 60 * 1000;

const stateStore = new Map<string, StateEntry>();
const exchangeStore = new Map<string, ExchangeEntry>();

function pruneExpired<T extends { createdAt: number }>(store: Map<string, T>, ttlMs: number): void {
  const cutoff = Date.now() - ttlMs;
  for (const [key, entry] of store.entries()) {
    if (entry.createdAt < cutoff) {
      store.delete(key);
    }
  }
}

export function isGoogleOAuthConfigured(): boolean {
  return Boolean(env.googleClientId && env.googleClientSecret);
}

export function resolveFrontendUrl(req: Request): string {
  if (env.frontendUrl) return env.frontendUrl.replace(/\/+$/, '');
  const host = req.get('host') || `localhost:${env.port}`;
  return `${req.protocol}://${host}`;
}

export function resolveCallbackUrl(req: Request): string {
  if (env.googleCallbackUrl) return env.googleCallbackUrl;
  if (env.renderExternalUrl) {
    return `${env.renderExternalUrl.replace(/\/+$/, '')}/api/auth/google/callback`;
  }
  const host = req.get('host') || `localhost:${env.port}`;
  return `${req.protocol}://${host}/api/auth/google/callback`;
}

export function createGoogleAuthorizationUrl(req: Request): string {
  pruneExpired(stateStore, STATE_TTL_MS);

  const state = crypto.randomBytes(24).toString('hex');
  const callbackUrl = resolveCallbackUrl(req);
  const frontendUrl = resolveFrontendUrl(req);
  const nextPath = sanitizeNextPath(String(req.query.next || ''));

  stateStore.set(state, {
    callbackUrl,
    frontendUrl,
    nextPath,
    createdAt: Date.now(),
  });

  const params = new URLSearchParams({
    client_id: env.googleClientId,
    redirect_uri: callbackUrl,
    response_type: 'code',
    scope: 'openid email profile',
    state,
    prompt: 'select_account',
  });

  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
}

export function consumeOAuthState(state: string): StateEntry | null {
  pruneExpired(stateStore, STATE_TTL_MS);
  if (!state) return null;
  const entry = stateStore.get(state);
  if (!entry) return null;
  stateStore.delete(state);
  return entry;
}

export async function exchangeGoogleAuthCode(
  code: string,
  callbackUrl: string
): Promise<GoogleUserInfo> {
  const tokenResp = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: env.googleClientId,
      client_secret: env.googleClientSecret,
      redirect_uri: callbackUrl,
      grant_type: 'authorization_code',
    }).toString(),
  });

  if (!tokenResp.ok) {
    const errText = await tokenResp.text().catch(() => '');
    throw new Error(`Google token exchange failed (${tokenResp.status}): ${errText.slice(0, 220)}`);
  }

  const tokenData = (await tokenResp.json()) as { access_token?: string };
  if (!tokenData.access_token) {
    throw new Error('Google token response did not include an access_token');
  }

  const userResp = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
    headers: { Authorization: `Bearer ${tokenData.access_token}` },
  });

  if (!userResp.ok) {
    const errText = await userResp.text().catch(() => '');
    throw new Error(`Google userinfo request failed (${userResp.status}): ${errText.slice(0, 220)}`);
  }

  const info = (await userResp.json()) as {
    sub?: string;
    email?: string;
    email_verified?: boolean | string;
    name?: string;
    picture?: string;
  };

  return {
    sub: String(info.sub || ''),
    email: String(info.email || '').trim().toLowerCase(),
    emailVerified: info.email_verified === true || String(info.email_verified).toLowerCase() === 'true',
    name: String(info.name || '').trim(),
    picture: String(info.picture || '').trim(),
  };
}

export function createLoginExchangeCode(payload: Omit<ExchangeEntry, 'createdAt'>): string {
  pruneExpired(exchangeStore, EXCHANGE_TTL_MS);
  const code = crypto.randomBytes(24).toString('hex');
  exchangeStore.set(code, {
    ...payload,
    createdAt: Date.now(),
  });
  return code;
}

export function consumeLoginExchangeCode(code: string): ExchangeEntry | null {
  pruneExpired(exchangeStore, EXCHANGE_TTL_MS);
  if (!code) return null;
  const entry = exchangeStore.get(code);
  if (!entry) return null;
  exchangeStore.delete(code);
  return entry;
}
