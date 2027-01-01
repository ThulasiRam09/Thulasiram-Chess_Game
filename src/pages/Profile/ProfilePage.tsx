import React, { useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Chess } from 'chess.js';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Award,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Crown,
  Download,
  Edit3,
  Flame,
  Gamepad2,
  Percent,
  Play,
  Save,
  Search,
  Sparkles,
  Swords,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { GlassCard } from '../../components/GlassCard/GlassCard';
import { GlassButton } from '../../components/Buttons/GlassButton';
import { ChessBoard } from '../../components/ChessBoard/ChessBoard';
import { LoadingScreen } from '../../components/Effects/LoadingScreen';
import { UserAvatar } from '../../components/Avatar/UserAvatar';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { api } from '../../services/api';
import { AVATAR_PRESETS, formatDuration } from '../../utils/chessHelpers';
import type { MatchHistoryItem, UserProfile } from '../../types/chess';

interface ReplayState {
  opponent: string;
  playedAs: 'white' | 'black';
  result: string;
  pgn: string;
  fens: string[];
  sans: string[];
  index: number;
}

export const ProfilePage: React.FC = () => {
  const { user: authUser, isAuthenticated, setUser } = useAuth();
  const { showToast } = useToast();
  const location = useLocation();
  const onboardingState = (location.state as {
    onboarding?: boolean;
    onboardingMessage?: string;
    authMethod?: string;
    emailConfigured?: boolean;
    emailSent?: boolean;
  } | null) || null;
  const [onboardingDismissed, setOnboardingDismissed] = useState(false);

  const [profile, setProfile] = useState<UserProfile | null>(authUser);
  const [history, setHistory] = useState<MatchHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [editing, setEditing] = useState(false);
  const [username, setUsername] = useState('');
  const [bio, setBio] = useState('');
  const [avatarId, setAvatarId] = useState('knight-violet');
  const [saving, setSaving] = useState(false);

  // History filters
  const [resultFilter, setResultFilter] = useState<'all' | 'win' | 'loss' | 'draw'>('all');
  const [opponentQuery, setOpponentQuery] = useState('');

  // Replay modal
  const [replay, setReplay] = useState<ReplayState | null>(null);

  useEffect(() => {
    if (!isAuthenticated || !authUser?.id) {
      setProfile(null);
      setHistory([]);
      setReplay(null);
      setEditing(false);
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    setReplay(null);
    api
      .getProfile()
      .then((res) => {
        if (!active) return;
        setProfile(res.user);
        setHistory(res.history);
        setUsername(res.user.username);
        setBio(res.user.bio || '');
        setAvatarId(res.user.profilePicture || 'knight-violet');
      })
      .catch((err) => {
        showToast(err instanceof Error ? err.message : 'Failed to load profile', 'error');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isAuthenticated, authUser?.id, showToast]);

  const filteredHistory = useMemo(() => {
    return history.filter((item) => {
      if (resultFilter !== 'all' && item.result !== resultFilter) return false;
      if (
        opponentQuery.trim() &&
        !item.opponent.toLowerCase().includes(opponentQuery.trim().toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [history, resultFilter, opponentQuery]);

  const openReplay = async (match: MatchHistoryItem) => {
    try {
      const detail = await api.getGameById(match.id);
      const startFen = new Chess().fen();
      const fens = [startFen, ...detail.game.moves.map((m) => m.fen)];
      const sans = detail.game.moves.map((m) => m.san);
      setReplay({
        opponent: match.opponent,
        playedAs: match.playedAs,
        result: `${match.result.toUpperCase()} (${match.resultReason || match.gameMode})`,
        pgn: detail.game.pgn || match.pgn || '',
        fens,
        sans,
        index: fens.length - 1,
      });
    } catch {
      if (match.finalFen) {
        setReplay({
          opponent: match.opponent,
          playedAs: match.playedAs,
          result: match.result.toUpperCase(),
          pgn: match.pgn || '',
          fens: [match.finalFen],
          sans: [],
          index: 0,
        });
      } else {
        showToast('Could not load match replay.', 'error');
      }
    }
  };

  const downloadPgn = (match: MatchHistoryItem) => {
    const content =
      match.pgn ||
      `[Event "CHESS ARENA"]\n[Date "${new Date(match.date).toISOString().slice(0, 10)}"]\n[Result "${match.result}"]\n\n`;
    const blob = new Blob([content], { type: 'application/x-chess-pgn;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `chess-arena-${match.id.slice(0, 8)}.pgn`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('PGN downloaded!', 'success');
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (username.trim().length < 3) {
      showToast('Username must be at least 3 characters', 'error');
      return;
    }

    setSaving(true);
    try {
      const res = await api.updateProfile({
        username: username.trim(),
        profilePicture: avatarId,
        bio: bio.trim(),
      });
      setProfile(res.user);
      setUser(res.user);
      setEditing(false);
      showToast('Profile updated!', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not update profile', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingScreen label="Loading player profile..." />;

  if (!isAuthenticated || !profile) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <GlassCard doubleBezel>
          <div className="space-y-4 py-4">
            <div className="w-14 h-14 rounded-2xl bg-violet-500/20 border border-violet-400/35 flex items-center justify-center mx-auto text-2xl">
              ♞
            </div>
            <h1 className="text-2xl font-bold text-white">Sign In to View Your Profile</h1>
            <p className="text-sm text-slate-300">
              Create an account or log in to save match history, replay games, and track your ELO rating.
            </p>
            <div className="flex justify-center gap-3 pt-2">
              <Link to="/login">
                <GlassButton variant="secondary">Login</GlassButton>
              </Link>
              <Link to="/register">
                <GlassButton variant="primary">Sign Up</GlassButton>
              </Link>
            </div>
          </div>
        </GlassCard>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-8">
      {/* Onboarding Welcome Banner */}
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
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pr-8">
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-400/35 text-[11px] font-semibold text-cyan-200">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>
                    {onboardingState.authMethod === 'google'
                      ? 'Connected with Google'
                      : 'Welcome to Chess Arena'}
                  </span>
                </div>
                <h2 className="text-lg sm:text-xl font-bold text-white">
                  Welcome aboard, {profile.username}!
                </h2>
                <p className="text-xs sm:text-sm text-slate-300 max-w-2xl">
                  {onboardingState.onboardingMessage ||
                    'Your account is ready — customize your board, challenge Stockfish AI, or invite friends to a match.'}
                </p>
                {onboardingState.emailSent && (
                  <p className="text-[11px] text-cyan-300/90">
                    We sent a welcome onboarding email to {profile.email}.
                  </p>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <Link to="/play/computer">
                  <GlassButton variant="primary" size="sm" icon={<Swords className="w-4 h-4" />}>
                    Play vs AI
                  </GlassButton>
                </Link>
                <Link to="/play/friend">
                  <GlassButton variant="secondary" size="sm" icon={<Users className="w-4 h-4" />}>
                    Play with Friend
                  </GlassButton>
                </Link>
              </div>
            </div>
          </GlassCard>
        </motion.div>
      )}

      {/* Header Profile Card */}
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
        <GlassCard doubleBezel>
          {!editing ? (
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="flex items-center gap-5">
                <UserAvatar
                  src={profile.profilePicture}
                  alt={profile.username}
                  className="w-20 h-20 rounded-3xl shadow-[0_0_30px_rgba(139,92,246,0.35)]"
                  textClassName="text-4xl"
                />
                <div>
                  <div className="flex flex-wrap items-center gap-3">
                    <h1 className="text-2xl sm:text-3xl font-bold text-white">
                      {profile.username}
                    </h1>
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-500/15 border border-cyan-400/35 text-xs font-mono font-bold text-cyan-200">
                      <Crown className="w-3.5 h-3.5" />
                      {profile.rating} ELO
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">
                    {profile.email} · Joined {new Date(profile.createdAt).toLocaleDateString()}
                  </p>
                  <p className="text-sm text-slate-300 mt-2 max-w-xl">
                    {profile.bio || 'No player bio yet. Click Edit Profile to personalize your arena card.'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 self-start md:self-center">
                <GlassButton
                  variant="secondary"
                  size="sm"
                  icon={<Edit3 className="w-4 h-4" />}
                  onClick={() => setEditing(true)}
                >
                  Edit Profile
                </GlassButton>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSaveProfile} className="space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-white">Edit Profile</h2>
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  className="text-slate-400 hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-slate-300 block mb-1.5">
                    Username
                  </label>
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    maxLength={24}
                    required
                    className="glass-input w-full rounded-xl px-4 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-300 block mb-1.5">
                    Bio
                  </label>
                  <input
                    type="text"
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    maxLength={240}
                    placeholder="Tell opponents about your playstyle..."
                    className="glass-input w-full rounded-xl px-4 py-2.5 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-2">
                  Choose Avatar
                </label>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
                  {AVATAR_PRESETS.map((preset) => {
                    const selected = avatarId === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => setAvatarId(preset.id)}
                        className={`relative p-3 rounded-2xl border flex flex-col items-center gap-1.5 transition-all ${
                          selected
                            ? 'bg-violet-500/25 border-cyan-400/70'
                            : 'bg-white/[0.04] border-white/10 hover:border-white/25'
                        }`}
                      >
                        <div
                          className={`w-10 h-10 rounded-xl bg-gradient-to-br ${preset.gradient} flex items-center justify-center text-xl text-white`}
                        >
                          {preset.symbol}
                        </div>
                        <span className="text-[11px] text-slate-300 truncate max-w-full">
                          {preset.label}
                        </span>
                        {selected && (
                          <Check className="w-3.5 h-3.5 text-cyan-300 absolute top-2 right-2" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex justify-end gap-2.5">
                <GlassButton
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => setEditing(false)}
                >
                  Cancel
                </GlassButton>
                <GlassButton
                  type="submit"
                  variant="primary"
                  size="sm"
                  disabled={saving}
                  icon={<Save className="w-4 h-4" />}
                >
                  {saving ? 'Saving...' : 'Save Changes'}
                </GlassButton>
              </div>
            </form>
          )}
        </GlassCard>
      </motion.div>

      {/* Statistics Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        {[
          { label: 'Total Matches', value: profile.stats.totalGames, icon: Gamepad2, tone: 'text-sky-300' },
          { label: 'Wins', value: profile.stats.wins, icon: Trophy, tone: 'text-emerald-300' },
          { label: 'Losses', value: profile.stats.losses, icon: Award, tone: 'text-rose-300' },
          { label: 'Draws', value: profile.stats.draws, icon: Award, tone: 'text-slate-300' },
          {
            label: 'Win Rate',
            value: `${profile.stats.winPercentage}%`,
            icon: Percent,
            tone: 'text-cyan-300',
          },
          {
            label: 'Win Streak',
            value: profile.currentStreak,
            icon: Flame,
            tone: 'text-amber-300',
          },
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <GlassCard key={stat.label} className="p-4 border border-white/10">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>{stat.label}</span>
                <Icon className={`w-4 h-4 ${stat.tone}`} />
              </div>
              <p className="text-2xl font-bold font-mono text-white mt-2">{stat.value}</p>
            </GlassCard>
          );
        })}
      </div>

      {/* Match History with Filters, Replay & PGN Download */}
      <GlassCard className="p-5 sm:p-6 border border-white/10 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-white">Game History & Replays</h2>
            <p className="text-xs text-slate-400">
              Filter past matches, step through replays, or download PGN files
            </p>
          </div>
          <Link to="/play">
            <GlassButton variant="primary" size="sm">
              Play Match
            </GlassButton>
          </Link>
        </div>

        {/* Filters */}
        {history.length > 0 && (
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-xs">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={opponentQuery}
                onChange={(e) => setOpponentQuery(e.target.value)}
                placeholder="Filter by opponent..."
                className="glass-input w-full rounded-xl pl-9 pr-3 py-2 text-xs"
              />
            </div>

            <div className="inline-flex p-1 rounded-full bg-white/[0.04] border border-white/10 self-start">
              {(['all', 'win', 'loss', 'draw'] as const).map((rf) => (
                <button
                  key={rf}
                  type="button"
                  onClick={() => setResultFilter(rf)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold capitalize transition-all ${
                    resultFilter === rf
                      ? 'bg-violet-500/35 text-white border border-violet-400/40'
                      : 'text-slate-400 hover:text-white border border-transparent'
                  }`}
                >
                  {rf}
                </button>
              ))}
            </div>
          </div>
        )}

        {filteredHistory.length === 0 ? (
          <div className="py-12 text-center space-y-3 border border-dashed border-white/15 rounded-2xl">
            <p className="text-sm text-slate-300">
              {history.length === 0
                ? 'You have not completed any matches yet.'
                : 'No matches match your current filters.'}
            </p>
            {history.length === 0 && (
              <Link to="/play">
                <GlassButton variant="secondary" size="sm">
                  Start Your First Game
                </GlassButton>
              </Link>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-white/10 text-xs uppercase text-slate-400">
                  <th className="py-3 pr-4">Opponent</th>
                  <th className="py-3 px-3">Result</th>
                  <th className="py-3 px-3">Time</th>
                  <th className="py-3 px-3">Moves</th>
                  <th className="py-3 px-3">Date</th>
                  <th className="py-3 pl-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {filteredHistory.map((m) => {
                  const badge =
                    m.result === 'win'
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/35'
                      : m.result === 'loss'
                        ? 'bg-rose-500/20 text-rose-300 border-rose-400/35'
                        : 'bg-sky-500/20 text-sky-300 border-sky-400/35';
                  return (
                    <tr key={m.id} className="hover:bg-white/[0.03] transition-colors">
                      <td className="py-3.5 pr-4">
                        <span className="font-semibold text-white block">{m.opponent}</span>
                        <span className="text-[11px] text-slate-400 capitalize">
                          {m.playedAs} · {m.resultReason || m.gameMode} · {formatDuration(m.durationSeconds)}
                        </span>
                      </td>
                      <td className="py-3.5 px-3">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold border capitalize ${badge}`}
                        >
                          {m.result}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 font-mono text-xs text-slate-300">
                        {m.timeControl}
                      </td>
                      <td className="py-3.5 px-3 font-mono text-xs text-slate-300">
                        {m.totalMoves}
                      </td>
                      <td className="py-3.5 px-3 text-xs text-slate-400">
                        <span className="inline-flex items-center gap-1 whitespace-nowrap">
                          <Calendar className="w-3 h-3" />
                          {new Date(m.date).toLocaleDateString()}
                        </span>
                      </td>
                      <td className="py-3.5 pl-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openReplay(m)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-violet-500/20 hover:bg-violet-500/35 border border-violet-400/35 text-xs font-semibold text-violet-200 transition-colors"
                            title="Replay match"
                          >
                            <Play className="w-3 h-3" />
                            Replay
                          </button>
                          <button
                            type="button"
                            onClick={() => downloadPgn(m)}
                            className="p-1.5 rounded-lg bg-white/[0.06] hover:bg-white/15 border border-white/10 text-slate-300 hover:text-white transition-colors"
                            title="Download PGN"
                            aria-label="Download PGN"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </GlassCard>

      {/* Interactive Replay Modal */}
      <AnimatePresence>
        {replay && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[75] flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4 overflow-y-auto"
            onClick={() => setReplay(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              onClick={(e) => e.stopPropagation()}
              className="double-bezel-outer max-w-2xl w-full my-6"
            >
              <div className="double-bezel-inner p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-bold text-white">
                      Replay vs {replay.opponent}
                    </h3>
                    <p className="text-xs text-cyan-300">
                      {replay.result} · Move {replay.index} of {Math.max(0, replay.fens.length - 1)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setReplay(null)}
                    className="p-2 rounded-full hover:bg-white/10 text-slate-400 hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <ChessBoard
                  fen={replay.fens[replay.index]}
                  orientation={replay.playedAs}
                  interactive={false}
                  onMove={() => false}
                  maxWidthClass="max-w-[400px]"
                />

                <div className="flex items-center justify-center gap-2">
                  <GlassButton
                    variant="secondary"
                    size="sm"
                    disabled={replay.index <= 0}
                    onClick={() => setReplay((r) => (r ? { ...r, index: 0 } : null))}
                    aria-label="Start of game"
                  >
                    <ChevronsLeft className="w-4 h-4" />
                  </GlassButton>
                  <GlassButton
                    variant="secondary"
                    size="sm"
                    disabled={replay.index <= 0}
                    onClick={() =>
                      setReplay((r) => (r ? { ...r, index: Math.max(0, r.index - 1) } : null))
                    }
                    aria-label="Previous move"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </GlassButton>
                  <span className="px-4 font-mono text-xs text-slate-200 min-w-[84px] text-center">
                    {replay.index === 0 ? 'Start' : replay.sans[replay.index - 1] || `#${replay.index}`}
                  </span>
                  <GlassButton
                    variant="secondary"
                    size="sm"
                    disabled={replay.index >= replay.fens.length - 1}
                    onClick={() =>
                      setReplay((r) =>
                        r ? { ...r, index: Math.min(r.fens.length - 1, r.index + 1) } : null
                      )
                    }
                    aria-label="Next move"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </GlassButton>
                  <GlassButton
                    variant="secondary"
                    size="sm"
                    disabled={replay.index >= replay.fens.length - 1}
                    onClick={() =>
                      setReplay((r) => (r ? { ...r, index: r.fens.length - 1 } : null))
                    }
                    aria-label="End of game"
                  >
                    <ChevronsRight className="w-4 h-4" />
                  </GlassButton>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
