import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Check, Eye, EyeOff, Lock, Mail, User, UserPlus } from 'lucide-react';
import { GlassCard } from '../../components/GlassCard/GlassCard';
import { GlassButton } from '../../components/Buttons/GlassButton';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  api,
  resolveGoogleOAuthUrl,
  sanitizeNextPath,
  type AuthProvidersResponse,
} from '../../services/api';
import { AVATAR_PRESETS } from '../../utils/chessHelpers';

export const RegisterPage: React.FC = () => {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { register, isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const justSubmittedRef = useRef(false);
  const nextPath = sanitizeNextPath(params.get('next'));
  const reason = params.get('reason');

  useEffect(() => {
    if (isAuthenticated && !justSubmittedRef.current) {
      navigate(nextPath || '/', { replace: true });
    }
  }, [isAuthenticated, navigate, nextPath]);

  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [profilePicture, setProfilePicture] = useState(AVATAR_PRESETS[0].id);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [providers, setProviders] = useState<AuthProvidersResponse | null>(null);
  const [oauthLoading, setOauthLoading] = useState(false);

  useEffect(() => {
    api
      .getOAuthProviders()
      .then((res) => setProviders(res))
      .catch(() => undefined);
  }, []);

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

  const strength =
    (password.length >= 6 ? 1 : 0) +
    (password.length >= 10 ? 1 : 0) +
    (/[A-Z]/.test(password) ? 1 : 0) +
    (/[0-9!@#$%^&*]/.test(password) ? 1 : 0);

  const strengthLabel =
    password.length === 0 ? '' : strength <= 1 ? 'Weak' : strength <= 2 ? 'Fair' : strength === 3 ? 'Good' : 'Strong';
  const strengthColor =
    strength <= 1 ? 'bg-rose-400' : strength <= 2 ? 'bg-amber-400' : strength === 3 ? 'bg-sky-400' : 'bg-emerald-400';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const cleanName = fullName.trim();
    const cleanUsername = username.trim();
    const cleanEmail = email.trim();

    if (!cleanName || cleanName.length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (cleanUsername.length < 3 || cleanUsername.length > 24) {
      setError('Username must be between 3 and 24 characters.');
      return;
    }
    if (!/^[a-zA-Z0-9_-]+$/.test(cleanUsername)) {
      setError('Username may only contain letters, numbers, underscores, and hyphens.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    justSubmittedRef.current = true;
    try {
      const res = await register({
        fullName: cleanName,
        username: cleanUsername,
        email: cleanEmail,
        password,
        profilePicture,
      });
      showToast(
        `Welcome to Chess Arena, ${res.user.username}!`,
        'success',
        res.onboardingMessage
      );
      const target = nextPath || '/';
      navigate(target, {
        replace: true,
        state:
          target === '/'
            ? {
                onboarding: true,
                onboardingMessage: res.onboardingMessage,
                authMethod: 'local',
                emailConfigured: res.emailConfigured,
                emailSent: res.emailSent,
              }
            : undefined,
      });
    } catch (err) {
      justSubmittedRef.current = false;
      setError(err instanceof Error ? err.message : 'Unable to create account.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[calc(100dvh-108px)] flex items-center justify-center px-3 sm:px-6 py-4 sm:py-6 lg:py-8">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="w-full max-w-md sm:max-w-xl lg:max-w-2xl"
      >
        <GlassCard doubleBezel>
          <div className="space-y-4 sm:space-y-5">
            <div className="text-center space-y-1.5">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-violet-500 to-cyan-400 flex items-center justify-center text-white text-xl mx-auto shadow-[0_0_24px_rgba(139,92,246,0.35)]">
                ♛
              </div>
              <h1 className="text-xl sm:text-2xl font-bold text-white">Create Your Account</h1>
              <p className="text-xs sm:text-sm text-slate-400">
                Save custom themes, replay matches, and climb the global leaderboard.
              </p>
            </div>

            {/* Google Sign-Up */}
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
              <span>Or sign up with Email</span>
              <div className="flex-1 h-px bg-white/10" />
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              {/* Row 1: Full Name | Username */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="register-fullname"
                    className="text-xs font-semibold text-slate-300 block mb-1"
                  >
                    Full Name
                  </label>
                  <input
                    id="register-fullname"
                    type="text"
                    autoComplete="name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Alex Morgan"
                    required
                    className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="register-username"
                    className="text-xs font-semibold text-slate-300 block mb-1"
                  >
                    Username
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      id="register-username"
                      type="text"
                      autoComplete="username"
                      maxLength={24}
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="GrandmasterAlex"
                      required
                      className="glass-input w-full rounded-xl pl-9 pr-3.5 py-2.5 text-sm"
                    />
                  </div>
                </div>
              </div>

              {/* Row 2: Email | Avatar Picker */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="register-email"
                    className="text-xs font-semibold text-slate-300 block mb-1"
                  >
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      id="register-email"
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      required
                      className="glass-input w-full rounded-xl pl-9 pr-3.5 py-2.5 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <span className="text-xs font-semibold text-slate-300 block mb-1">
                    Pick Your Arena Avatar
                  </span>
                  <div className="grid grid-cols-6 gap-1.5">
                    {AVATAR_PRESETS.map((preset) => {
                      const selected = profilePicture === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => setProfilePicture(preset.id)}
                          title={preset.label}
                          className={`relative h-10 sm:h-[42px] rounded-xl border flex items-center justify-center transition-all ${
                            selected
                              ? 'bg-violet-500/25 border-cyan-400/70 scale-[1.04]'
                              : 'bg-white/[0.04] border-white/10 hover:border-white/25'
                          }`}
                        >
                          <div
                            className={`w-7 h-7 rounded-lg bg-gradient-to-br ${preset.gradient} flex items-center justify-center text-sm text-white`}
                          >
                            {preset.symbol}
                          </div>
                          {selected && (
                            <Check className="w-3 h-3 text-cyan-300 absolute -top-1 -right-1 bg-[#080B14] rounded-full" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Row 3: Password | Confirm Password */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="register-password"
                    className="text-xs font-semibold text-slate-300 block mb-1"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      id="register-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Min 6 chars"
                      required
                      className="glass-input w-full rounded-xl pl-9 pr-9 py-2.5 text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((s) => !s)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
                <div>
                  <label
                    htmlFor="register-confirm"
                    className="text-xs font-semibold text-slate-300 block mb-1"
                  >
                    Confirm Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      id="register-confirm"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Repeat password"
                      required
                      className="glass-input w-full rounded-xl pl-9 pr-3.5 py-2.5 text-sm"
                    />
                  </div>
                </div>
              </div>

              {password.length > 0 && (
                <div className="flex items-center gap-2">
                  <div className="flex-1 flex gap-1 h-1.5">
                    {[1, 2, 3, 4].map((bar) => (
                      <span
                        key={bar}
                        className={`flex-1 rounded-full transition-colors ${
                          strength >= bar ? strengthColor : 'bg-white/10'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-[11px] text-slate-300 font-medium">{strengthLabel}</span>
                </div>
              )}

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
                icon={<UserPlus className="w-4 h-4" />}
              >
                {submitting ? 'Creating Account...' : 'Sign Up'}
              </GlassButton>
            </form>

            <div className="pt-2.5 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-400">
              <span>
                Have an account?{' '}
                <Link
                  to={
                    nextPath
                      ? `/login?next=${encodeURIComponent(nextPath)}${
                          reason ? `&reason=${encodeURIComponent(reason)}` : ''
                        }`
                      : '/login'
                  }
                  className="text-cyan-300 hover:text-cyan-200 font-semibold"
                >
                  Login
                </Link>
              </span>
              <Link to="/play/computer" className="text-slate-300 hover:text-white transition-colors">
                Play vs AI as Guest
              </Link>
            </div>
          </div>
        </GlassCard>
      </motion.div>
    </div>
  );
};
