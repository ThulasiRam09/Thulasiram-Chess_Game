import React from 'react';
import { Link } from 'react-router-dom';
import { Home, Swords } from 'lucide-react';
import { GlassCard } from '../../components/GlassCard/GlassCard';
import { GlassButton } from '../../components/Buttons/GlassButton';

export const NotFoundPage: React.FC = () => {
  return (
    <div className="max-w-lg mx-auto px-4 py-20 text-center">
      <GlassCard doubleBezel>
        <div className="space-y-5 py-4">
          <div className="text-6xl font-display font-bold bg-gradient-to-r from-violet-400 via-sky-300 to-cyan-300 bg-clip-text text-transparent">
            404
          </div>
          <h1 className="text-2xl font-bold text-white">Square Not Found</h1>
          <p className="text-sm text-slate-300">
            The page you are looking for has moved off the board. Return home or jump into a new match.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link to="/">
              <GlassButton variant="primary" icon={<Home className="w-4 h-4" />}>
                Back to Home
              </GlassButton>
            </Link>
            <Link to="/play">
              <GlassButton variant="secondary" icon={<Swords className="w-4 h-4" />}>
                Play Chess
              </GlassButton>
            </Link>
          </div>
        </div>
      </GlassCard>
    </div>
  );
};
