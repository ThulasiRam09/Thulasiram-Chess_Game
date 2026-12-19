import React from 'react';
import { motion } from 'framer-motion';

export const LoadingScreen: React.FC<{ label?: string }> = ({ label = 'Preparing the Arena...' }) => {
  return (
    <div className="min-h-[70dvh] flex flex-col items-center justify-center p-6">
      <motion.div
        initial={{ opacity: 0, scale: 0.92 }}
        animate={{ opacity: 1, scale: 1 }}
        className="glass-panel rounded-3xl px-8 py-7 flex flex-col items-center gap-4 text-center"
      >
        <div className="relative w-14 h-14 flex items-center justify-center">
          <div className="absolute inset-0 rounded-2xl border-2 border-violet-500/30 border-t-cyan-400 animate-spin" />
          <span className="text-2xl text-violet-300">♞</span>
        </div>
        <div>
          <p className="text-base font-semibold text-white tracking-wide">CHESS ARENA</p>
          <p className="text-xs text-slate-400 mt-1">{label}</p>
        </div>
      </motion.div>
    </div>
  );
};
