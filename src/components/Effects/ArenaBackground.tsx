import React from 'react';

const FLOATING_GLYPHS = [
  { symbol: '♞', left: '8%', top: '18%', delay: '0s', size: 'text-3xl' },
  { symbol: '♛', left: '88%', top: '14%', delay: '1.8s', size: 'text-4xl' },
  { symbol: '♜', left: '14%', top: '76%', delay: '3.2s', size: 'text-3xl' },
  { symbol: '♝', left: '84%', top: '72%', delay: '2.4s', size: 'text-3xl' },
  { symbol: '♟', left: '52%', top: '86%', delay: '1.1s', size: 'text-2xl' },
];

export const ArenaBackground: React.FC = () => {
  return (
    <div className="fixed inset-0 -z-10 overflow-hidden pointer-events-none">
      {/* Deep midnight to navy/purple base */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 80% 60% at 20% 10%, rgba(36, 20, 71, 0.85) 0%, transparent 60%), radial-gradient(ellipse 70% 55% at 85% 20%, rgba(16, 23, 42, 0.95) 0%, transparent 65%), linear-gradient(160deg, #080B14 0%, #10172A 52%, #191034 100%)',
        }}
      />

      {/* Floating blurred gradient orbs */}
      <div
        className="absolute -top-24 -left-24 w-[420px] h-[420px] rounded-full blur-[120px] opacity-35 animate-float-slow"
        style={{ background: 'radial-gradient(circle, #8B5CF6 0%, transparent 70%)' }}
      />
      <div
        className="absolute top-1/3 -right-28 w-[460px] h-[460px] rounded-full blur-[130px] opacity-25 animate-pulse-glow"
        style={{ background: 'radial-gradient(circle, #38BDF8 0%, transparent 70%)' }}
      />
      <div
        className="absolute -bottom-32 left-1/3 w-[380px] h-[380px] rounded-full blur-[130px] opacity-20 animate-float-slow"
        style={{
          background: 'radial-gradient(circle, #22D3EE 0%, transparent 70%)',
          animationDelay: '3s',
        }}
      />

      {/* Subtle chess grid mesh */}
      <div
        className="absolute inset-0 opacity-[0.035]"
        style={{
          backgroundImage:
            'linear-gradient(rgba(255,255,255,0.2) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.2) 1px, transparent 1px)',
          backgroundSize: '64px 64px',
        }}
      />

      {/* Subtle floating chess silhouettes */}
      {FLOATING_GLYPHS.map((g, idx) => (
        <span
          key={idx}
          className={`absolute ${g.size} text-white/[0.04] select-none animate-float-slow`}
          style={{ left: g.left, top: g.top, animationDelay: g.delay }}
        >
          {g.symbol}
        </span>
      ))}
    </div>
  );
};
