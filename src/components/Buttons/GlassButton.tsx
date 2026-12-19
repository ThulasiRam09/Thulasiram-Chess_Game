import React from 'react';

interface GlassButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  icon?: React.ReactNode;
}

export const GlassButton: React.FC<GlassButtonProps> = ({
  variant = 'primary',
  size = 'md',
  icon,
  className = '',
  children,
  disabled,
  ...rest
}) => {
  const sizeClass =
    size === 'sm'
      ? 'px-3.5 py-2 text-xs'
      : size === 'lg'
        ? 'px-7 py-3.5 text-base'
        : 'px-5 py-2.5 text-sm';

  const variantClass =
    variant === 'primary'
      ? 'btn-primary-glow text-white font-semibold border border-white/20'
      : variant === 'danger'
        ? 'bg-rose-500/15 hover:bg-rose-500/25 text-rose-200 border border-rose-400/30 hover:border-rose-400/55 font-medium'
        : variant === 'ghost'
          ? 'bg-transparent hover:bg-white/10 text-slate-300 hover:text-white border border-transparent font-medium'
          : 'bg-white/[0.07] hover:bg-white/[0.13] text-slate-100 border border-white/15 hover:border-cyan-400/40 font-medium backdrop-blur-md';

  return (
    <button
      disabled={disabled}
      className={`inline-flex items-center justify-center gap-2 rounded-full transition-all duration-200 active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none ${sizeClass} ${variantClass} ${className}`}
      {...rest}
    >
      {icon && <span className="shrink-0">{icon}</span>}
      <span>{children}</span>
    </button>
  );
};
