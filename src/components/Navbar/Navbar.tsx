import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BookOpen,
  Crown,
  Home,
  LogIn,
  LogOut,
  Menu,
  Settings,
  Swords,
  Trophy,
  User,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSettings } from '../../context/SettingsContext';
import { useExitGuard } from '../../context/ExitGuardContext';
import { UserAvatar } from '../Avatar/UserAvatar';

const NAV_LINKS = [
  { to: '/', label: 'Home', icon: Home },
  { to: '/play', label: 'Play', icon: Swords },
  { to: '/learn', label: 'Learn', icon: BookOpen },
  { to: '/leaderboard', label: 'Leaderboard', icon: Trophy },
];

export const Navbar: React.FC = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const { soundEnabled, toggleSound, setIsSettingsOpen } = useSettings();
  const { safeNavigate, isActiveGame } = useExitGuard();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const handleNavClick = (e: React.MouseEvent, to: string) => {
    if (isActiveGame) {
      e.preventDefault();
      setMobileOpen(false);
      safeNavigate(to);
    }
  };

  return (
    <header className="sticky top-0 z-50 px-3 sm:px-6 pt-3">
      <nav className="max-w-7xl mx-auto glass-panel rounded-2xl px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
        {/* Left: Logo + Knight Icon */}
        <Link to="/" onClick={(e) => handleNavClick(e, '/')} className="flex items-center gap-3 group shrink-0">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500 via-indigo-500 to-cyan-400 p-[1px] shadow-[0_0_20px_rgba(139,92,246,0.35)] group-hover:scale-105 transition-transform">
            <div className="w-full h-full rounded-[11px] bg-[#0B1020] flex items-center justify-center text-xl">
              <span className="bg-gradient-to-br from-cyan-300 to-violet-400 bg-clip-text text-transparent">
                ♞
              </span>
            </div>
          </div>
          <div className="leading-tight">
            <span className="font-display font-bold text-base sm:text-lg tracking-wide text-white block">
              CHESS ARENA
            </span>
            <span className="text-[10px] tracking-[0.16em] uppercase text-cyan-300/80 hidden sm:block">
              Think Ahead. Play Smart.
            </span>
          </div>
        </Link>

        {/* Center: Navigation Links */}
        <div className="hidden md:flex items-center gap-1.5 bg-white/[0.04] border border-white/10 rounded-full p-1">
          {NAV_LINKS.map((item) => {
            const Icon = item.icon;
            const displayLabel = item.to === '/' && isAuthenticated ? 'Dashboard' : item.label;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={(e) => handleNavClick(e, item.to)}
                className={({ isActive }) =>
                  `flex items-center gap-2 px-4 py-1.5 rounded-full text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-gradient-to-r from-violet-500/30 to-sky-500/25 text-white border border-violet-400/40 shadow-[0_0_16px_rgba(139,92,246,0.22)]'
                      : 'text-slate-300 hover:text-white hover:bg-white/[0.06] border border-transparent'
                  }`
                }
              >
                <Icon className="w-4 h-4" />
                <span>{displayLabel}</span>
              </NavLink>
            );
          })}
        </div>

        {/* Right: Sound, Settings, Auth/Profile */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleSound}
            className="p-2 rounded-xl bg-white/[0.05] hover:bg-white/10 border border-white/10 text-slate-300 hover:text-cyan-300 transition-colors"
            title={soundEnabled ? 'Mute sound' : 'Enable sound'}
            aria-label={soundEnabled ? 'Mute sound' : 'Enable sound'}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => setIsSettingsOpen(true)}
            className="p-2 rounded-xl bg-white/[0.05] hover:bg-white/10 border border-white/10 text-slate-300 hover:text-violet-300 transition-colors"
            title="Arena Preferences"
            aria-label="Open Arena Preferences"
          >
            <Settings className="w-4 h-4" />
          </button>

          {isAuthenticated && user ? (
            <div className="hidden sm:flex items-center gap-2">
              <Link
                to="/profile"
                className="flex items-center gap-2.5 pl-1.5 pr-3 py-1 rounded-full bg-white/[0.06] hover:bg-white/10 border border-white/15 transition-all"
              >
                <UserAvatar
                  src={user.profilePicture}
                  alt={user.username}
                  className="w-7 h-7 rounded-full shadow-inner"
                  textClassName="text-sm"
                />
                <div className="text-left leading-tight">
                  <span className="text-xs font-semibold text-white block max-w-[100px] truncate">
                    {user.username}
                  </span>
                  <span className="text-[10px] text-cyan-300 font-mono flex items-center gap-0.5">
                    <Crown className="w-2.5 h-2.5" />
                    {user.rating}
                  </span>
                </div>
              </Link>
              <button
                type="button"
                onClick={() => {
                  logout();
                  navigate('/');
                }}
                className="p-2 rounded-xl bg-white/[0.05] hover:bg-rose-500/20 border border-white/10 hover:border-rose-400/35 text-slate-300 hover:text-rose-200 transition-colors"
                title="Log out"
                aria-label="Log out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="hidden sm:flex items-center gap-2">
              <Link
                to="/login"
                className="px-3.5 py-1.5 rounded-full text-xs font-semibold text-slate-200 hover:text-white bg-white/[0.06] hover:bg-white/10 border border-white/15 transition-all flex items-center gap-1.5"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Login</span>
              </Link>
              <Link
                to="/register"
                className="px-4 py-1.5 rounded-full text-xs font-semibold text-white btn-primary-glow border border-white/20"
              >
                Sign Up
              </Link>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            className="md:hidden p-2 rounded-xl bg-white/[0.06] border border-white/15 text-slate-200"
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </nav>

      {/* Mobile Dropdown Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="md:hidden mt-2 max-w-7xl mx-auto glass-panel rounded-2xl p-3 space-y-1.5 border border-white/15"
          >
            {NAV_LINKS.map((item) => {
              const Icon = item.icon;
              const displayLabel = item.to === '/' && isAuthenticated ? 'Dashboard' : item.label;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  onClick={(e) => {
                    setMobileOpen(false);
                    handleNavClick(e, item.to);
                  }}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-violet-500/25 text-white border border-violet-400/35'
                        : 'text-slate-300 hover:bg-white/10'
                    }`
                  }
                >
                  <Icon className="w-4 h-4" />
                  <span>{displayLabel}</span>
                </NavLink>
              );
            })}

            <div className="pt-2 border-t border-white/10 flex flex-col gap-2">
              {isAuthenticated && user ? (
                <>
                  <Link
                    to="/profile"
                    onClick={(e) => {
                      setMobileOpen(false);
                      handleNavClick(e, '/profile');
                    }}
                    className="flex items-center justify-between px-4 py-2.5 rounded-xl bg-white/[0.05] text-sm font-semibold text-white"
                  >
                    <span className="flex items-center gap-2">
                      <User className="w-4 h-4 text-cyan-300" />
                      {user.username}
                    </span>
                    <span className="text-xs font-mono text-cyan-300">{user.rating} ELO</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      logout();
                      setMobileOpen(false);
                      navigate('/');
                    }}
                    className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-500/15 text-rose-200 text-sm font-medium"
                  >
                    <LogOut className="w-4 h-4" />
                    Log Out
                  </button>
                </>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    to="/login"
                    onClick={(e) => {
                      setMobileOpen(false);
                      handleNavClick(e, '/login');
                    }}
                    className="text-center py-2.5 rounded-xl bg-white/[0.06] border border-white/15 text-sm font-semibold text-white"
                  >
                    Login
                  </Link>
                  <Link
                    to="/register"
                    onClick={(e) => {
                      setMobileOpen(false);
                      handleNavClick(e, '/register');
                    }}
                    className="text-center py-2.5 rounded-xl btn-primary-glow text-sm font-semibold text-white"
                  >
                    Sign Up
                  </Link>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};
