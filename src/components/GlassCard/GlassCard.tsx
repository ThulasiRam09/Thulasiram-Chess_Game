import React from 'react';
import { motion, type HTMLMotionProps } from 'framer-motion';

interface GlassCardProps extends HTMLMotionProps<'div'> {
  hoverable?: boolean;
  doubleBezel?: boolean;
  children: React.ReactNode;
}

export const GlassCard: React.FC<GlassCardProps> = ({
  hoverable = false,
  doubleBezel = false,
  className = '',
  children,
  ...rest
}) => {
  if (doubleBezel) {
    return (
      <motion.div
        className={`double-bezel-outer ${hoverable ? 'glass-panel-hover' : ''} ${className}`}
        {...rest}
      >
        <div className="double-bezel-inner p-5 sm:p-6 h-full">{children}</div>
      </motion.div>
    );
  }

  return (
    <motion.div
      className={`glass-panel rounded-[20px] ${hoverable ? 'glass-panel-hover' : ''} ${className}`}
      {...rest}
    >
      {children}
    </motion.div>
  );
};
