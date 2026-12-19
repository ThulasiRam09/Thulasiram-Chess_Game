import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Check, Eye, EyeOff, Lock, Mail, User, UserPlus } from 'lucide-react';
import { GlassCard } from '../../components/GlassCard/GlassCard';
import { GlassButton } from '../../components/Buttons/GlassButton';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { AVATAR_PRESETS } from '../../utils/chessHelpers';

export const RegisterPage: React.FC = () => {
  const navigate = useNavigate();
  const { register } = useAuth();
  const { showToast } = useToast();

  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [profilePicture, setProfilePicture] = useState(AVATAR_PRESETS[0].id);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const strength =
    (password.length >= 6 ? 1 : 0) +
    (password.length >= 10 ? 1 : 0) +
    (/[A-Z]/.test(password) ? 1 : 0) +
    (/[0-9!@#$%^&*]/.test(password) ? 1 : 0);

  const strengthLabel =
    password.length === 0 ? '' : strength <= 1 ? 'Weak' : strength <= 2 ? 'Fair' : strength === 3 ? 'Good' : 'Strong';
  const strengthColor =
    strength <= 1 ? 'bg-rose-400' : strength === 2 ? 'bg-amber-400' : strength === 3 ? 'bg-sky-400' : 'bg-emerald-400';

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
    try {
      const user = await register({
        fullName: cleanName,
        username: cleanUsername,
        email: cleanEmail,
        password,
        profilePicture,
      });
      showToast(`Welcome to Chess Arena, ${user.username}!`, 'success');
      navigate('/profile');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create account.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto px-4 sm:px-6 py-10 sm:py-14">
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <GlassCard doubleBezel>
          <div className="space-y-5">
            <div className="text-center space-y-2">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-violet-500 to-cyan-400 flex items-center justify-center text-white text-2xl mx-auto shadow-[0_0_24px_rgba(139,92,246,0.35)]">
                ♛
              </div>
              <h1 className="text-2xl font-bold text-white">Create Your Account</h1>
              <p className="text-xs sm:text-sm text-slate-400">
                Save custom themes, replay matches, and climb the global leaderboard.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="register-fullname"
                    className="text-xs font-semibold text-slate-300 block mb-1.5"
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
                    className="glass-input w-full rounded-xl px-4 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="register-username"
                    className="text-xs font-semibold text-slate-300 block mb-1.5"
                  >
                    Username
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="register-username"
                      type="text"
                      autoComplete="username"
                      maxLength={24}
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="GrandmasterAlex"
                      required
                      className="glass-input w-full rounded-xl pl-10 pr-4 py-2.5 text-sm"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label
                  htmlFor="register-email"
                  className="text-xs font-semibold text-slate-300 block mb-1.5"
                >
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="register-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    required
                    className="glass-input w-full rounded-xl pl-10 pr-4 py-2.5 text-sm"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="register-password"
                    className="text-xs font-semibold text-slate-300 block mb-1.5"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="register-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Min 6 chars"
                      required
                      className="glass-input w-full rounded-xl pl-10 pr-9 py-2.5 text-sm"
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
                    className="text-xs font-semibold text-slate-300 block mb-1.5"
                  >
                    Confirm Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="register-confirm"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Repeat password"
                      required
                      className="glass-input w-full rounded-xl pl-10 pr-4 py-2.5 text-sm"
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

              <div>
                <span className="text-xs font-semibold text-slate-300 block mb-2">
                  Pick Your Arena Avatar
                </span>
                <div className="grid grid-cols-6 gap-2">
                  {AVATAR_PRESETS.map((preset) => {
                    const selected = profilePicture === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => setProfilePicture(preset.id)}
                        title={preset.label}
                        className={`relative aspect-square rounded-xl border flex items-center justify-center transition-all ${
                          selected
                            ? 'bg-violet-500/25 border-cyan-400/70 scale-105'
                            : 'bg-white/[0.04] border-white/10 hover:border-white/25'
                        }`}
                      >
                        <div
                          className={`w-8 h-8 rounded-lg bg-gradient-to-br ${preset.gradient} flex items-center justify-center text-lg text-white`}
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

              {error && (
                <div className="rounded-xl bg-rose-500/15 border border-rose-400/35 px-3.5 py-2.5 text-xs text-rose-200">
                  {error}
                </div>
              )}

              <GlassButton
                type="submit"
                variant="primary"
                size="lg"
                className="w-full"
                disabled={submitting}
                icon={<UserPlus className="w-4 h-4" />}
              >
                {submitting ? 'Creating Account...' : 'Sign Up'}
              </GlassButton>
            </form>

            <div className="pt-2 border-t border-white/10 text-center flex items-center justify-between text-xs text-slate-400">
              <span>
                Have an account?{' '}
                <Link to="/login" className="text-cyan-300 hover:text-cyan-200 font-semibold">
                  Login
                </Link>
              </span>
              <Link to="/play" className="text-slate-300 hover:text-white">
                Continue as Guest
              </Link>
            </div>
          </div>
        </GlassCard>
      </motion.div>
    </div>
  );
};
