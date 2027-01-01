import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  BookOpen,
  Bot,
  ChevronRight,
  Crown,
  Flame,
  Gamepad2,
  Percent,
  ShieldCheck,
  Sparkles,
  Swords,
  Trophy,
  User,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { GlassCard } from '../../components/GlassCard/GlassCard';
import { GlassButton } from '../../components/Buttons/GlassButton';
import { ChessPieceSvg } from '../../components/ChessBoard/ChessPieceSvg';
import { UserAvatar } from '../../components/Avatar/UserAvatar';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import type { PlatformStats } from '../../types/chess';

const PREVIEW_BOARD: Array<{ type: 'p' | 'n' | 'b' | 'r' | 'q' | 'k'; color: 'w' | 'b' } | null> = [
  { type: 'r', color: 'b' }, null, { type: 'b', color: 'b' }, { type: 'q', color: 'b' },
  { type: 'r', color: 'b' }, null, { type: 'k', color: 'b' }, null,
  { type: 'p', color: 'b' }, { type: 'p', color: 'b' }, null, null,
  { type: 'p', color: 'b' }, { type: 'p', color: 'b' }, { type: 'p', color: 'b' }, { type: 'p', color: 'b' },
  null, null, { type: 'n', color: 'b' }, null, null, null, null, null,
  null, null, null, { type: 'p', color: 'b' }, { type: 'p', color: 'w' }, null, null, null,
  null, null, { type: 'b', color: 'w' }, { type: 'p', color: 'w' }, null, { type: 'n', color: 'w' }, null, null,
  null, null, null, null, null, null, null, null,
  { type: 'p', color: 'w' }, { type: 'p', color: 'w' }, { type: 'p', color: 'w' }, null,
  null, { type: 'p', color: 'w' }, { type: 'p', color: 'w' }, { type: 'p', color: 'w' },
  { type: 'r', color: 'w' }, { type: 'n', color: 'w' }, null, { type: 'q', color: 'w' },
  null, { type: 'r', color: 'w' }, { type: 'k', color: 'w' }, null,
];

interface OnboardingLocationState {
  onboarding?: boolean;
  onboardingMessage?: string;
  authMethod?: string;
  emailSent?: boolean;
}

export const HomePage: React.FC = () => {
  const { isAuthenticated, user, refreshUser } = useAuth();
  const location = useLocation();
  const onboardingState = (location.state as OnboardingLocationState | null) || null;
  const [onboardingDismissed, setOnboardingDismissed] = useState(false);

  useEffect(() => {
    if (isAuthenticated) {
      refreshUser().catch(() => undefined);
    }
  }, [isAuthenticated, refreshUser]);

  const [stats, setStats] = useState<PlatformStats>({
    totalGamesPlayed: 0,
    activePlayers: 1,
    registeredPlayers: 0,
    totalMatchesWon: 0,
  });
  const [statsLoaded, setStatsLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    api
      .getPlatformStats()
      .then((data) => {
        if (active) {
          setStats(data);
          setStatsLoaded(true);
        }
      })
      .catch(() => {
        if (active) setStatsLoaded(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const statItems = [
    {
      label: 'Total Games Played',
      value: statsLoaded ? stats.totalGamesPlayed.toLocaleString() : '—',
      icon: Gamepad2,
      color: 'text-violet-300',
    },
    {
      label: 'Active Players Online',
      value: statsLoaded ? Math.max(1, stats.activePlayers).toLocaleString() : '—',
      icon: Zap,
      color: 'text-cyan-300',
    },
    {
      label: 'Registered Players',
      value: statsLoaded ? stats.registeredPlayers.toLocaleString() : '—',
      icon: Users,
      color: 'text-sky-300',
    },
    {
      label: 'Total Matches Won',
      value: statsLoaded ? stats.totalMatchesWon.toLocaleString() : '—',
      icon: Trophy,
      color: 'text-emerald-300',
    },
  ];

  const features = [
    {
      title: 'Play Against AI',
      description: 'Challenge an intelligent computer opponent powered by Stockfish 16 NNUE across five skill tiers.',
      icon: Bot,
      to: '/play/computer',
      cta: 'Challenge AI',
      glow: 'from-violet-500/20 to-indigo-500/10 text-violet-300',
    },
    {
      title: 'Play With Friends',
      description: 'Create private rooms with instant 6-character codes and challenge your friends online in real time.',
      icon: Users,
      to: isAuthenticated
        ? '/play/friend'
        : '/login?reason=friends_auth_required&next=%2Fplay%2Ffriend',
      cta: isAuthenticated ? 'Create or Join Room' : 'Sign In to Play',
      glow: 'from-sky-500/20 to-cyan-500/10 text-cyan-300',
    },
    {
      title: 'Improve Your Skills',
      description: 'Learn chess strategies, tactical patterns, and special moves on interactive training boards.',
      icon: BookOpen,
      to: '/learn',
      cta: 'Open Academy',
      glow: 'from-emerald-500/20 to-teal-500/10 text-emerald-300',
    },
  ];

  const renderArenaFeaturesAndTelemetry = () => (
    <>
      {/* Feature Cards Section */}
      <section id="features" className={isAuthenticated ? 'py-8 sm:py-10' : 'py-12 sm:py-16'}>
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-white">
              {isAuthenticated ? 'Quick Launch Arena' : 'Built for Every Kind of Player'}
            </h2>
            <p className="text-sm sm:text-base text-slate-400 mt-1">
              Train against an adaptive engine, challenge friends online, or study tactics.
            </p>
          </div>
          <Link
            to="/play"
            className="text-sm font-semibold text-cyan-300 hover:text-cyan-200 inline-flex items-center gap-1"
          >
            Jump into a match <ChevronRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {features.map((feat, idx) => {
            const Icon = feat.icon;
            return (
              <motion.div
                key={feat.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.5, delay: idx * 0.08 }}
              >
                <Link to={feat.to} className="block h-full group">
                  <GlassCard hoverable doubleBezel className="h-full">
                    <div className="flex flex-col h-full justify-between space-y-5">
                      <div className="space-y-4">
                        <div
                          className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${feat.glow} border border-white/15 flex items-center justify-center`}
                        >
                          <Icon className="w-6 h-6" />
                        </div>
                        <h3 className="text-xl font-bold text-white group-hover:text-cyan-200 transition-colors">
                          {feat.title}
                        </h3>
                        <p className="text-sm text-slate-300 leading-relaxed">
                          {feat.description}
                        </p>
                      </div>
                      <div className="inline-flex items-center gap-1.5 text-sm font-semibold text-cyan-300 group-hover:translate-x-1 transition-transform">
                        <span>{feat.cta}</span>
                        <ArrowRight className="w-4 h-4" />
                      </div>
                    </div>
                  </GlassCard>
                </Link>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* Live Arena Statistics */}
      <section className="pt-8">
        <GlassCard className="p-6 sm:p-8 border border-white/12">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-white">Arena Telemetry</h2>
              <p className="text-xs sm:text-sm text-slate-400">
                Real-time statistics recorded by Chess Arena servers
              </p>
            </div>
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-xs font-medium text-emerald-300 self-start sm:self-auto">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              Live Server Metrics
            </span>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {statItems.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.label}
                  className="rounded-2xl bg-white/[0.04] border border-white/10 p-4 sm:p-5 flex flex-col gap-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-400">{item.label}</span>
                    <Icon className={`w-4 h-4 ${item.color}`} />
                  </div>
                  <span className="text-2xl sm:text-3xl font-bold font-mono text-white">
                    {item.value}
                  </span>
                </div>
              );
            })}
          </div>
        </GlassCard>
      </section>
    </>
  );

  // Authenticated Player Dashboard
  if (isAuthenticated && user) {
    const personalStats = [
      {
        label: 'ELO Rating',
        value: user.rating.toLocaleString(),
        sub: 'Current competitive rating',
        icon: Crown,
        color: 'text-cyan-300',
      },
      {
        label: 'Total Matches',
        value: user.stats.totalGames.toLocaleString(),
        sub: `${user.stats.wins}W · ${user.stats.losses}L · ${user.stats.draws}D`,
        icon: Gamepad2,
        color: 'text-violet-300',
      },
      {
        label: 'Wins / Win Rate',
        value: `${user.stats.wins} (${user.stats.winPercentage}%)`,
        sub: 'Across ranked games',
        icon: Percent,
        color: 'text-emerald-300',
      },
      {
        label: 'Best Win Streak',
        value: user.bestStreak.toLocaleString(),
        sub: `Current streak: ${user.currentStreak}`,
        icon: Flame,
        color: 'text-amber-300',
      },
    ];

    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 sm:pt-10 pb-20 space-y-6">
        {/* Dismissible Onboarding Banner */}
        {onboardingState?.onboarding && !onboardingDismissed && (
          <motion.div initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }}>
            <GlassCard className="p-5 sm:p-6 border border-cyan-400/35 bg-gradient-to-r from-violet-500/15 via-slate-900/60 to-cyan-500/15 relative">
              <button
                type="button"
                onClick={() => setOnboardingDismissed(true)}
                aria-label="Dismiss welcome banner"
                className="absolute top-3.5 right-3.5 p-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.14] text-slate-300 hover:text-white transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
              <div className="space-y-1.5 pr-8">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-400/35 text-[11px] font-semibold text-cyan-200">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>
                    {onboardingState.authMethod === 'google'
                      ? 'Connected with Google'
                      : 'Welcome to Chess Arena'}
                  </span>
                </div>
                <h2 className="text-lg sm:text-xl font-bold text-white">
                  You&apos;re all set, {user.username}!
                </h2>
                <p className="text-xs sm:text-sm text-slate-300 max-w-2xl">
                  {onboardingState.onboardingMessage ||
                    'Your account is ready — customize your board, challenge Stockfish AI, or invite friends to a match.'}
                </p>
                {onboardingState.emailSent && (
                  <p className="text-[11px] text-cyan-300/90">
                    We sent a welcome onboarding email to {user.email}.
                  </p>
                )}
              </div>
            </GlassCard>
          </motion.div>
        )}

        {/* Player Dashboard Hero Card */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.32, 0.72, 0, 1] }}
        >
          <GlassCard doubleBezel>
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="flex items-center gap-4 sm:gap-5">
                <UserAvatar
                  src={user.profilePicture}
                  alt={user.username}
                  className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl shadow-[0_0_28px_rgba(139,92,246,0.35)]"
                  textClassName="text-3xl sm:text-4xl"
                />
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-400/35 text-xs font-mono font-bold text-cyan-200">
                      <Crown className="w-3.5 h-3.5" />
                      {user.rating} ELO
                    </span>
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/35 text-xs font-mono font-bold text-amber-200">
                      <Flame className="w-3.5 h-3.5" />
                      {user.currentStreak} streak
                    </span>
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-bold text-white truncate">
                    {onboardingState?.onboarding
                      ? `Welcome aboard, ${user.username}!`
                      : `Welcome back, ${user.username}!`}
                  </h1>
                  <p className="text-xs sm:text-sm text-slate-300 max-w-xl">
                    Ready for your next match? Jump straight into Stockfish AI, create a private friend room, or check your profile and match replays.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <Link to="/play/computer">
                  <GlassButton variant="primary" size="md" icon={<Swords className="w-4 h-4" />}>
                    Play vs AI
                  </GlassButton>
                </Link>
                <Link to="/play/friend">
                  <GlassButton variant="secondary" size="md" icon={<Users className="w-4 h-4" />}>
                    Play with Friend
                  </GlassButton>
                </Link>
                <Link to="/profile">
                  <GlassButton variant="ghost" size="md" icon={<User className="w-4 h-4" />}>
                    My Profile
                  </GlassButton>
                </Link>
              </div>
            </div>
          </GlassCard>
        </motion.div>

        {/* Personal Performance Stats Grid */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {personalStats.map((item, idx) => {
            const Icon = item.icon;
            return (
              <motion.div
                key={item.label}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: idx * 0.05 }}
              >
                <GlassCard className="p-4 sm:p-5 border border-white/10 h-full flex flex-col justify-between gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-slate-400">{item.label}</span>
                    <Icon className={`w-4 h-4 shrink-0 ${item.color}`} />
                  </div>
                  <div>
                    <span className="text-xl sm:text-2xl font-bold font-mono text-white block">
                      {item.value}
                    </span>
                    <span className="text-[11px] text-slate-400">{item.sub}</span>
                  </div>
                </GlassCard>
              </motion.div>
            );
          })}
        </section>

        {renderArenaFeaturesAndTelemetry()}
      </div>
    );
  }

  // Guest Landing View
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pb-20">
      {/* Hero Section */}
      <section className="pt-10 sm:pt-16 pb-16 lg:pb-24 grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, ease: [0.32, 0.72, 0, 1] }}
          className="lg:col-span-6 space-y-6"
        >
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/[0.06] border border-white/15 text-xs font-medium text-cyan-200 backdrop-blur-md">
            <Sparkles className="w-3.5 h-3.5 text-violet-300" />
            <span>Think Ahead. Play Smart.</span>
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-white leading-[1.06]">
            Master the Board.{' '}
            <span className="bg-gradient-to-r from-violet-400 via-sky-300 to-cyan-300 bg-clip-text text-transparent">
              Own the Game.
            </span>
          </h1>

          <p className="text-base sm:text-lg text-slate-300 max-w-xl leading-relaxed">
            Challenge your mind, sharpen your strategy, and experience chess like never before.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link to="/play/computer">
              <GlassButton
                variant="primary"
                size="lg"
                icon={<Crown className="w-5 h-5" />}
              >
                Play vs AI (Guest)
              </GlassButton>
            </Link>
            <Link to="/register">
              <GlassButton variant="secondary" size="lg">
                Sign Up
              </GlassButton>
            </Link>
            <Link to="/login">
              <GlassButton variant="ghost" size="lg">
                Login
              </GlassButton>
            </Link>
          </div>
          <p className="text-xs text-slate-400">
            Guests can play against Stockfish AI. Sign in to play with friends, save ratings, and keep match replays.
          </p>

          <div className="flex flex-wrap items-center gap-6 pt-3 text-xs sm:text-sm text-slate-400">
            <span className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-300" />
              Server-Validated Multiplayer
            </span>
            <span className="flex items-center gap-2">
              <Bot className="w-4 h-4 text-violet-300" />
              Stockfish 16 Engine
            </span>
          </div>
        </motion.div>

        {/* Hero Visual: 3D-style Glass Chessboard */}
        <motion.div
          initial={{ opacity: 0, scale: 0.94, y: 24 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.75, delay: 0.1, ease: [0.32, 0.72, 0, 1] }}
          className="lg:col-span-6 relative flex justify-center"
        >
          {/* Ambient glow behind board */}
          <div className="absolute inset-6 rounded-full bg-gradient-to-tr from-violet-600/25 via-sky-500/20 to-cyan-400/25 blur-3xl -z-10" />

          <div className="relative w-full max-w-[460px] [perspective:1100px]">
            <motion.div
              whileHover={{ rotateX: 4, rotateY: -4 }}
              transition={{ type: 'spring', stiffness: 180, damping: 20 }}
              className="double-bezel-outer shadow-[0_32px_90px_rgba(8,11,20,0.85)]"
              style={{ transform: 'rotateX(10deg) rotateY(-8deg)' }}
            >
              <div className="double-bezel-inner p-3">
                <div className="grid grid-cols-8 aspect-square rounded-xl overflow-hidden border border-white/15">
                  {PREVIEW_BOARD.map((piece, index) => {
                    const row = Math.floor(index / 8);
                    const col = index % 8;
                    const isLight = (row + col) % 2 === 0;
                    const isHighlight = index === 28 || index === 52;
                    return (
                      <div
                        key={index}
                        className="relative aspect-square flex items-center justify-center"
                        style={{
                          backgroundColor: isHighlight
                            ? 'rgba(56, 189, 248, 0.42)'
                            : isLight
                              ? '#DCE7F7'
                              : '#394B7A',
                        }}
                      >
                        {piece && (
                          <div className="w-[82%] h-[82%]">
                            <ChessPieceSvg type={piece.type} color={piece.color} />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </motion.div>

            {/* Floating Glass HUD Card Top-Right */}
            <motion.div
              animate={{ y: [0, -8, 0] }}
              transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
              className="hidden sm:flex glass-panel rounded-2xl px-4 py-2.5 items-center gap-3 absolute -top-5 -right-5 border border-cyan-400/30 shadow-xl"
            >
              <div className="w-8 h-8 rounded-xl bg-cyan-500/20 flex items-center justify-center text-cyan-300">
                <Zap className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-white">Real-Time Sync</p>
                <p className="text-[11px] text-slate-300">Instant Socket.IO Rooms</p>
              </div>
            </motion.div>

            {/* Floating Glass HUD Card Bottom-Left */}
            <motion.div
              animate={{ y: [0, 8, 0] }}
              transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
              className="hidden sm:flex glass-panel rounded-2xl px-4 py-2.5 items-center gap-3 absolute -bottom-5 -left-5 border border-violet-400/30 shadow-xl"
            >
              <div className="w-8 h-8 rounded-xl bg-violet-500/20 flex items-center justify-center text-violet-300 text-lg">
                ♞
              </div>
              <div>
                <p className="text-xs font-bold text-white">Stockfish 16 NNUE</p>
                <p className="text-[11px] text-slate-300">5 Adaptive Skill Levels</p>
              </div>
            </motion.div>
          </div>
        </motion.div>
      </section>

      {renderArenaFeaturesAndTelemetry()}
    </div>
  );
};
