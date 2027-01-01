import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Bot, Cpu, Globe2, Lock, Shield, Users } from 'lucide-react';
import { GlassCard } from '../../components/GlassCard/GlassCard';
import { GlassButton } from '../../components/Buttons/GlassButton';
import { useAuth } from '../../context/AuthContext';

export const PlayPage: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const friendHref = isAuthenticated
    ? '/play/friend'
    : '/login?reason=friends_auth_required&next=%2Fplay%2Ffriend';
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-16">
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
        className="text-center max-w-2xl mx-auto mb-12 space-y-3"
      >
        <h1 className="text-3xl sm:text-5xl font-bold text-white tracking-tight">
          Choose Your Battleground
        </h1>
        <p className="text-sm sm:text-base text-slate-300">
          Test your calculations against Stockfish AI or launch a private real-time room with a friend.
        </p>
      </motion.div>

      <div className="grid md:grid-cols-2 gap-8">
        {/* Option 1: Play With Computer */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.05 }}
          whileHover={{ y: -6 }}
        >
          <GlassCard hoverable doubleBezel className="h-full">
            <div className="flex flex-col justify-between h-full space-y-7 p-1 sm:p-2">
              <div className="space-y-5">
                {/* Illustration Panel */}
                <div className="relative h-44 rounded-2xl bg-gradient-to-br from-violet-600/25 via-indigo-900/40 to-slate-900/70 border border-white/10 overflow-hidden flex items-center justify-center">
                  <div className="absolute -right-8 -top-8 w-36 h-36 rounded-full bg-violet-500/25 blur-2xl" />
                  <div className="relative flex items-center gap-5">
                    <div className="w-20 h-20 rounded-2xl glass-panel flex items-center justify-center text-violet-300 border border-violet-400/35 shadow-[0_0_30px_rgba(139,92,246,0.3)]">
                      <Bot className="w-10 h-10" />
                    </div>
                    <div className="space-y-2">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-violet-500/20 border border-violet-400/30 text-xs font-semibold text-violet-200">
                        <Cpu className="w-3.5 h-3.5" />
                        Stockfish 16 WASM
                      </span>
                      <p className="text-xs text-slate-300 max-w-[180px]">
                        5 calibrated difficulty tiers from 650 to 2200 ELO.
                      </p>
                    </div>
                  </div>
                </div>

                <div>
                  <h2 className="text-2xl font-bold text-white">Play With Computer</h2>
                  <p className="text-sm text-slate-300 mt-2 leading-relaxed">
                    Challenge an intelligent chess engine. Pick your side, time control, and AI strength, with undo support and instant analysis.
                  </p>
                </div>
              </div>

              <Link to="/play/computer" className="block">
                <GlassButton
                  variant="primary"
                  size="lg"
                  className="w-full"
                  icon={<ArrowRight className="w-4 h-4" />}
                >
                  Play Against AI
                </GlassButton>
              </Link>
            </div>
          </GlassCard>
        </motion.div>

        {/* Option 2: Play With Friend */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.12 }}
          whileHover={{ y: -6 }}
        >
          <GlassCard hoverable doubleBezel className="h-full">
            <div className="flex flex-col justify-between h-full space-y-7 p-1 sm:p-2">
              <div className="space-y-5">
                {/* Illustration Panel */}
                <div className="relative h-44 rounded-2xl bg-gradient-to-br from-cyan-500/20 via-sky-900/40 to-slate-900/70 border border-white/10 overflow-hidden flex items-center justify-center">
                  <div className="absolute -left-8 -bottom-8 w-36 h-36 rounded-full bg-cyan-400/25 blur-2xl" />
                  <div className="relative flex items-center gap-5">
                    <div className="w-20 h-20 rounded-2xl glass-panel flex items-center justify-center text-cyan-300 border border-cyan-400/35 shadow-[0_0_30px_rgba(34,211,238,0.28)]">
                      <Users className="w-10 h-10" />
                    </div>
                    <div className="space-y-2">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-500/20 border border-cyan-400/30 text-xs font-semibold text-cyan-200">
                        <Globe2 className="w-3.5 h-3.5" />
                        Live Socket.IO Sync
                      </span>
                      <p className="text-xs text-slate-300 max-w-[180px]">
                        6-char room codes, live clocks, chat, and rematches.
                      </p>
                    </div>
                  </div>
                </div>

                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2 className="text-2xl font-bold text-white">Play With Friend</h2>
                    {!isAuthenticated && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/35 text-[11px] font-semibold text-amber-200">
                        <Lock className="w-3 h-3" />
                        Sign In Required
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-slate-300 mt-2 leading-relaxed">
                    Invite a friend and enjoy a real-time chess match across browsers or devices with server-validated rules.
                  </p>
                </div>
              </div>

              <Link to={friendHref} className="block">
                <GlassButton
                  variant="primary"
                  size="lg"
                  className="w-full"
                  icon={isAuthenticated ? <Shield className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                >
                  {isAuthenticated ? 'Play With Friend' : 'Sign In to Play With Friend'}
                </GlassButton>
              </Link>
            </div>
          </GlassCard>
        </motion.div>
      </div>
    </div>
  );
};
