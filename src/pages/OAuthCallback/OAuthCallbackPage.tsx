import React, { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { api, sanitizeNextPath } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { GlassCard } from '../../components/GlassCard/GlassCard';
import type { UserProfile } from '../../types/chess';

interface OAuthExchangeResult {
  token: string;
  user: UserProfile;
  isNewUser: boolean;
  authMethod: 'google';
  onboardingMessage?: string;
  emailConfigured?: boolean;
  emailSent?: boolean;
  nextPath?: string;
}

// Deduplicates single-use OAuth code exchanges across React 18 StrictMode double-mounts.
const inFlightOAuthExchanges = new Map<string, Promise<OAuthExchangeResult>>();

function exchangeOnce(code: string): Promise<OAuthExchangeResult> {
  const existing = inFlightOAuthExchanges.get(code);
  if (existing) return existing;

  const promise = api.exchangeOAuthCode(code).then(
    (res) => {
      setTimeout(() => inFlightOAuthExchanges.delete(code), 5000);
      return res;
    },
    (err) => {
      inFlightOAuthExchanges.delete(code);
      throw err;
    }
  );
  inFlightOAuthExchanges.set(code, promise);
  return promise;
}

export const OAuthCallbackPage: React.FC = () => {
  const [params] = useSearchParams();
  const code = params.get('code') || '';
  const { completeOAuthLogin } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    if (!code) {
      navigate('/login?oauthError=state_expired', { replace: true });
      return;
    }

    let active = true;
    exchangeOnce(code)
      .then((res) => {
        if (!active) return;
        completeOAuthLogin({ token: res.token, user: res.user });
        showToast(
          res.isNewUser
            ? `Welcome to Chess Arena, ${res.user.username}!`
            : `Welcome back, ${res.user.username}!`,
          'success',
          res.onboardingMessage
        );
        const savedNext = sessionStorage.getItem('chess_arena_post_auth_redirect');
        sessionStorage.removeItem('chess_arena_post_auth_redirect');
        const target =
          sanitizeNextPath(res.nextPath) || sanitizeNextPath(savedNext) || '/';

        navigate(target, {
          replace: true,
          state:
            target === '/'
              ? {
                  onboarding: res.isNewUser,
                  onboardingMessage: res.onboardingMessage,
                  authMethod: res.authMethod,
                  emailConfigured: res.emailConfigured,
                  emailSent: res.emailSent,
                }
              : undefined,
        });
      })
      .catch(() => {
        if (!active) return;
        navigate('/login?oauthError=state_expired', { replace: true });
      });

    return () => {
      active = false;
    };
  }, [code, completeOAuthLogin, navigate, showToast]);

  return (
    <div className="min-h-[calc(100dvh-108px)] flex items-center justify-center px-4 py-12">
      <GlassCard doubleBezel className="max-w-md w-full">
        <div className="py-6 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-violet-500 to-cyan-400 flex items-center justify-center text-white text-2xl mx-auto animate-pulse">
            ♞
          </div>
          <h1 className="text-xl font-bold text-white">Completing Secure Sign-In...</h1>
          <p className="text-xs sm:text-sm text-slate-400">
            Connecting your Google account to Chess Arena.
          </p>
        </div>
      </GlassCard>
    </div>
  );
};
