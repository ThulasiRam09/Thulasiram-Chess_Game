import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Crown, Medal, Trophy } from 'lucide-react';
import { GlassCard } from '../../components/GlassCard/GlassCard';
import { GlassButton } from '../../components/Buttons/GlassButton';
import { LoadingScreen } from '../../components/Effects/LoadingScreen';
import { api } from '../../services/api';
import { getAvatarPreset } from '../../utils/chessHelpers';
import type { LeaderboardEntry } from '../../types/chess';

type Period = 'daily' | 'weekly' | 'all-time';

export const LeaderboardPage: React.FC = () => {
  const [period, setPeriod] = useState<Period>('all-time');
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    api
      .getLeaderboard(period)
      .then((res) => {
        if (active) setEntries(res.entries);
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Failed to load leaderboard');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [period]);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-cyan-300 mb-2">
            <Trophy className="w-4 h-4" />
            <span>Global Rankings</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold text-white">Leaderboard</h1>
          <p className="text-sm text-slate-400 mt-1">
            Verified player ratings and match statistics from Chess Arena.
          </p>
        </div>

        {/* Period Tabs */}
        <div className="inline-flex p-1 rounded-full glass-panel border border-white/10 self-start">
          {(
            [
              { id: 'daily', label: 'Daily' },
              { id: 'weekly', label: 'Weekly' },
              { id: 'all-time', label: 'All-Time' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setPeriod(tab.id)}
              className={`px-4 py-1.5 rounded-full text-xs sm:text-sm font-semibold transition-all ${
                period === tab.id
                  ? 'bg-gradient-to-r from-violet-500 to-sky-500 text-white shadow-md'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <LoadingScreen label="Fetching rankings..." />
      ) : error ? (
        <GlassCard className="p-8 text-center space-y-3 border border-rose-400/25">
          <p className="text-sm text-rose-200">{error}</p>
        </GlassCard>
      ) : entries.length === 0 ? (
        <GlassCard doubleBezel>
          <div className="py-12 text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-white/[0.06] border border-white/15 flex items-center justify-center mx-auto text-cyan-300">
              <Medal className="w-7 h-7" />
            </div>
            <h2 className="text-xl font-bold text-white">No Ranked Matches Yet</h2>
            <p className="text-sm text-slate-300 max-w-md mx-auto">
              {period === 'all-time'
                ? 'Register an account and complete matches to claim the top spot on the global leaderboard.'
                : `No registered players have completed ranked matches in the ${period} window yet.`}
            </p>
            <div className="pt-2">
              <Link to="/play">
                <GlassButton variant="primary">Play a Match</GlassButton>
              </Link>
            </div>
          </div>
        </GlassCard>
      ) : (
        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}>
          <GlassCard doubleBezel>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-white/10 text-xs uppercase text-slate-400">
                    <th className="py-3 pr-3 w-16">Rank</th>
                    <th className="py-3 px-3">Player</th>
                    <th className="py-3 px-3">Rating</th>
                    <th className="py-3 px-3">Wins</th>
                    <th className="py-3 px-3">Games</th>
                    <th className="py-3 pl-3 text-right">Win %</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {entries.map((entry) => {
                    const avatar = getAvatarPreset(entry.profilePicture);
                    const rankBadge =
                      entry.rank === 1
                        ? 'bg-amber-400/20 text-amber-300 border-amber-400/40'
                        : entry.rank === 2
                          ? 'bg-slate-300/20 text-slate-200 border-slate-300/40'
                          : entry.rank === 3
                            ? 'bg-orange-400/20 text-orange-300 border-orange-400/40'
                            : 'bg-white/[0.05] text-slate-400 border-white/10';
                    return (
                      <tr key={entry.userId} className="hover:bg-white/[0.03] transition-colors">
                        <td className="py-3.5 pr-3">
                          <span
                            className={`inline-flex items-center justify-center w-8 h-8 rounded-xl border font-mono text-xs font-bold ${rankBadge}`}
                          >
                            #{entry.rank}
                          </span>
                        </td>
                        <td className="py-3.5 px-3">
                          <div className="flex items-center gap-3">
                            <div
                              className={`w-9 h-9 rounded-xl bg-gradient-to-br ${avatar.gradient} flex items-center justify-center text-base text-white shrink-0`}
                            >
                              {avatar.symbol}
                            </div>
                            <span className="font-semibold text-white">{entry.username}</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-3">
                          <span className="inline-flex items-center gap-1 font-mono font-bold text-cyan-300">
                            <Crown className="w-3.5 h-3.5" />
                            {entry.rating}
                          </span>
                        </td>
                        <td className="py-3.5 px-3 font-mono text-emerald-300 font-semibold">
                          {entry.wins}
                        </td>
                        <td className="py-3.5 px-3 font-mono text-slate-300">
                          {entry.totalGames}
                        </td>
                        <td className="py-3.5 pl-3 text-right font-mono text-slate-200">
                          {entry.winPercentage}%
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </GlassCard>
        </motion.div>
      )}
    </div>
  );
};
