import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Award,
  Calendar,
  Check,
  Crown,
  Edit3,
  Flame,
  Gamepad2,
  Percent,
  Save,
  Trophy,
  X,
} from 'lucide-react';
import { GlassCard } from '../../components/GlassCard/GlassCard';
import { GlassButton } from '../../components/Buttons/GlassButton';
import { LoadingScreen } from '../../components/Effects/LoadingScreen';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { api } from '../../services/api';
import { AVATAR_PRESETS, getAvatarPreset } from '../../utils/chessHelpers';
import type { MatchHistoryItem, UserProfile } from '../../types/chess';

export const ProfilePage: React.FC = () => {
  const { user: authUser, isAuthenticated, setUser } = useAuth();
  const { showToast } = useToast();

  const [profile, setProfile] = useState<UserProfile | null>(authUser);
  const [history, setHistory] = useState<MatchHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [editing, setEditing] = useState(false);
  const [username, setUsername] = useState('');
  const [bio, setBio] = useState('');
  const [avatarId, setAvatarId] = useState('knight-violet');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      setLoading(false);
      return;
    }

    let active = true;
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
  }, [isAuthenticated, showToast]);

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
              Create an account or log in to save match history, track your ELO rating, and appear on the global leaderboard.
            </p>
            <div className="flex justify-center gap-3 pt-2">
              <Link to="/login">
                <GlassButton variant="secondary">Login</GlassButton>
              </Link>
              <Link to="/register">
                <GlassButton variant="primary">Create Account</GlassButton>
              </Link>
            </div>
          </div>
        </GlassCard>
      </div>
    );
  }

  const avatar = getAvatarPreset(profile.profilePicture);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-8">
      {/* Header Profile Card */}
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
        <GlassCard doubleBezel>
          {!editing ? (
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="flex items-center gap-5">
                <div
                  className={`w-20 h-20 rounded-3xl bg-gradient-to-br ${avatar.gradient} flex items-center justify-center text-4xl text-white shadow-[0_0_30px_rgba(139,92,246,0.35)] shrink-0`}
                >
                  {avatar.symbol}
                </div>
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
                  <p className="text-xs text-slate-400 mt-1">{profile.email}</p>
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
          { label: 'Total Games', value: profile.stats.totalGames, icon: Gamepad2, tone: 'text-sky-300' },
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
            label: 'Current Streak',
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

      {/* Match History */}
      <GlassCard className="p-5 sm:p-6 border border-white/10">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-xl font-bold text-white">Recent Match History</h2>
            <p className="text-xs text-slate-400">Your latest completed matches on Chess Arena</p>
          </div>
          <Link to="/play">
            <GlassButton variant="primary" size="sm">
              Play Match
            </GlassButton>
          </Link>
        </div>

        {history.length === 0 ? (
          <div className="py-12 text-center space-y-3 border border-dashed border-white/15 rounded-2xl">
            <p className="text-sm text-slate-300">You have not completed any matches yet.</p>
            <Link to="/play">
              <GlassButton variant="secondary" size="sm">
                Start Your First Game
              </GlassButton>
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-white/10 text-xs uppercase text-slate-400">
                  <th className="py-3 pr-4">Opponent</th>
                  <th className="py-3 px-3">Result</th>
                  <th className="py-3 px-3">Time Control</th>
                  <th className="py-3 px-3">Moves</th>
                  <th className="py-3 pl-3 text-right">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {history.map((m) => {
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
                          Played as {m.playedAs} · {m.resultReason || m.gameMode}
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
                      <td className="py-3.5 pl-3 text-right text-xs text-slate-400">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {new Date(m.date).toLocaleDateString()}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </GlassCard>
    </div>
  );
};
