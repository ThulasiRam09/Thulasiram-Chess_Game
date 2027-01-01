import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Eye, EyeOff, Lock, LogIn, Mail, Sparkles, X } from 'lucide-react';
import { GlassCard } from '../../components/GlassCard/GlassCard';
import { GlassButton } from '../../components/Buttons/GlassButton';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  api,
  getBackendOrigin,
  resolveGoogleOAuthUrl,
  sanitizeNextPath,
  type AuthProvidersResponse,
} from '../../services/api';

function getOAuthErrorMessage(code: string): string {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const redirectUri = `${getBackendOrigin()}/api/auth/google/callback`;
  const messages: Record<string, string> = {
    not_configured:
      'Google Sign-In is not configured on this server yet. Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in your environment variables.',
    state_expired: `Your Google sign-in session expired or was already used. Start and finish sign-in on ${origin} and try again.`,
    access_denied:
      'Google denied access. If your Google OAuth app is in Testing mode, add your Gmail under Test Users in Google Cloud Console.',
    invalid_client:
      'Google rejected the Client ID or Client Secret. Check GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET and restart the server.',
    redirect_mismatch: `Google OAuth redirect mismatch. Confirm ${redirectUri} is added under Authorized redirect URIs in Google Cloud Console.`,
    token_error:
      'Google token exchange failed. Check server logs and verify GOOGLE_CLIENT_SECRET and redirect URI.',
    unverified_email:
      'Your Google email address is not verified. Verify it with Google or sign in with email and password.',
    missing_identity: 'Google did not return the required email and profile information.',
    invalid_response: 'Unexpected response from Google. Please try again.',
    oauth_failed: 'Google sign-in was cancelled or failed. Please try again.',
  };
  return messages[code] || 'Google sign-in failed. Please try again.';
}

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { login, isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const justSubmittedRef = useRef(false);

  const nextPath = sanitizeNextPath(params.get('next'));
  const reason = params.get('reason');
  const inviteCodeMatch = nextPath.match(/^\/(?:game|play\/friend)\/([A-Za-z0-9]{6})(?:\/|$)/);
  const inviteRoomCode = inviteCodeMatch ? inviteCodeMatch[1].toUpperCase() : '';
  const friendsNotice =
    reason === 'friends_auth_required'
      ? inviteRoomCode
        ? `Sign in with Google or Email to join room ${inviteRoomCode} and start your match! Without signing in, you can still play against Stockfish AI.`
        : 'Sign in with Google or Email to play with friends. Without signing in, you can still play against Stockfish AI.'
      : '';

  useEffect(() => {
    if (isAuthenticated && !justSubmittedRef.current) {
      navigate(nextPath || '/', { replace: true });
    }
  }, [isAuthenticated, navigate, nextPath]);

  const [identifier, setIdentifier] = useState(
    () => localStorage.getItem('chess_arena_remember_user') || ''
  );
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(
    () => Boolean(localStorage.getItem('chess_arena_remember_user'))
  );
  const [forgotOpen, setForgotOpen] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [providers, setProviders] = useState<AuthProvidersResponse | null>(null);
  const [oauthLoading, setOauthLoading] = useState(false);

  useEffect(() => {
    const oauthErr = params.get('oauthError');
    if (oauthErr) setError(getOAuthErrorMessage(oauthErr));
    api
      .getOAuthProviders()
      .then((res) => setProviders(res))
      .catch(() => undefined);
  }, [params]);

  const handleGoogleSignIn = async () => {
    if (oauthLoading) return;
    setError('');
    setOauthLoading(true);
    const result = await resolveGoogleOAuthUrl(providers, nextPath);
    if (result.providers) setProviders(result.providers);
    if (!result.ok || !result.url) {
      setError(result.error || 'Google Sign-In is unavailable right now.');
      setOauthLoading(false);
      return;
    }
    if (nextPath) {
      sessionStorage.setItem('chess_arena_post_auth_redirect', nextPath);
    } else {
      sessionStorage.removeItem('chess_arena_post_auth_redirect');
    }
    window.location.assign(result.url);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const clean = identifier.trim();
    if (!clean) {
      setError('Please enter your email address or username.');
      return;
    }
    if (!password) {
      setError('Please enter your password.');
      return;
    }

    setSubmitting(true);
    justSubmittedRef.current = true;
    try {
      const user = await login(clean, password, rememberMe);
      if (rememberMe) {
        localStorage.setItem('chess_arena_remember_user', clean);
      } else {
        localStorage.removeItem('chess_arena_remember_user');
      }
      showToast(`Welcome back, ${user.username}!`, 'success');
      navigate(nextPath || '/', { replace: true });
    } catch (err) {
      justSubmittedRef.current = false;
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[calc(100dvh-108px)] flex items-center justify-center px-3 sm:px-6 py-5 sm:py-8">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="w-full max-w-md sm:max-w-lg"
      >
        <GlassCard doubleBezel>
          <div className="space-y-5">
            <div className="text-center space-y-1.5">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-violet-500 to-cyan-400 flex items-center justify-center text-white text-xl mx-auto shadow-[0_0_24px_rgba(139,92,246,0.35)]">
                ♞
              </div>
              <h1 className="text-xl sm:text-2xl font-bold text-white">Welcome Back</h1>
              <p className="text-xs sm:text-sm text-slate-400">
                Sign in to sync your rating, custom themes, and match history.
              </p>
            </div>

            {friendsNotice && (
              <div className="rounded-xl bg-cyan-500/15 border border-cyan-400/35 px-3.5 py-2.5 text-xs text-cyan-100 leading-relaxed">
                {friendsNotice}
              </div>
            )}

            {/* Google Sign-In */}
            <button
              type="button"
              disabled={oauthLoading}
              onClick={handleGoogleSignIn}
              className="w-full py-2.5 sm:py-3 px-4 rounded-2xl bg-white/[0.08] hover:bg-white/[0.14] border border-white/15 hover:border-cyan-400/45 text-xs sm:text-sm font-semibold text-white flex items-center justify-center gap-2.5 transition-all active:scale-[0.99] disabled:opacity-60"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                />
              </svg>
              <span>{oauthLoading ? 'Connecting to Google...' : 'Continue with Google'}</span>
            </button>

            <div className="flex items-center gap-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              <div className="flex-1 h-px bg-white/10" />
              <span>Or sign in with Email</span>
              <div className="flex-1 h-px bg-white/10" />
            </div>

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label
                  htmlFor="login-identifier"
                  className="text-xs font-semibold text-slate-300 block mb-1"
                >
                  Email or Username
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="login-identifier"
                    type="text"
                    autoComplete="username"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="you@example.com or username"
                    required
                    className="glass-input w-full rounded-xl pl-10 pr-4 py-2.5 text-sm"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="text-xs font-semibold text-slate-300 block mb-1"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    required
                    className="glass-input w-full rounded-xl pl-10 pr-10 py-2.5 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition-colors"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs">
                <label className="flex items-center gap-2 text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="accent-violet-500 rounded"
                  />
                  <span>Remember me</span>
                </label>
                <button
                  type="button"
                  onClick={() => setForgotOpen(true)}
                  className="text-cyan-300 hover:text-cyan-200 font-medium"
                >
                  Forgot password?
                </button>
              </div>

              {error && (
                <div className="rounded-xl bg-rose-500/15 border border-rose-400/35 px-3.5 py-2.5 text-xs text-rose-200">
                  {error}
                </div>
              )}

              <GlassButton
                type="submit"
                variant="primary"
                size="lg"
                className="w-full py-3 sm:py-3.5 text-sm sm:text-base"
                disabled={submitting}
                icon={<LogIn className="w-4 h-4" />}
              >
                {submitting ? 'Signing In...' : 'Sign In'}
              </GlassButton>
            </form>

            <div className="pt-2.5 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-400">
              <span>
                New to Chess Arena?{' '}
                <Link
                  to={
                    nextPath
                      ? `/register?next=${encodeURIComponent(nextPath)}${
                          reason ? `&reason=${encodeURIComponent(reason)}` : ''
                        }`
                      : '/register'
                  }
                  className="text-cyan-300 hover:text-cyan-200 font-semibold"
                >
                  Sign Up
                </Link>
              </span>
              <Link
                to="/play/computer"
                className="inline-flex items-center gap-1.5 text-slate-300 hover:text-white transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5 text-violet-300" />
                Play vs AI as Guest
              </Link>
            </div>
          </div>
        </GlassCard>
      </motion.div>

      <AnimatePresence>
        {forgotOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/75 backdrop-blur-md p-4"
            onClick={() => setForgotOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              className="glass-panel rounded-3xl p-6 max-w-sm w-full border border-white/15 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-white">Password Recovery</h2>
                <button
                  type="button"
                  onClick={() => setForgotOpen(false)}
                  className="text-slate-400 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                Password reset emails require an SMTP or Resend email provider configured in your server environment. In the meantime, you can sign in with Google, continue as a guest, or create a new account.
              </p>
              <GlassButton
                variant="primary"
                size="sm"
                className="w-full"
                onClick={() => setForgotOpen(false)}
              >
                Got It
              </GlassButton>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
