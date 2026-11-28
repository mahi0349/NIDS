import React from 'react';

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'normal' | 'attack' | 'critical' | 'high' | 'medium' | 'low' | 'neutral' | 'info';
  size?: 'sm' | 'md';
  pulse?: boolean;
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = 'neutral',
  size = 'md',
  pulse = false,
}) => {
  const getStyles = () => {
    switch (variant) {
      case 'normal':
        return 'bg-emerald-500/10 text-emerald-300 border-emerald-500/25';
      case 'attack':
      case 'critical':
        return 'bg-rose-500/12 text-rose-300 border-rose-500/30 shadow-[0_0_10px_-3px_rgba(244,63,94,0.3)]';
      case 'high':
        return 'bg-amber-500/10 text-amber-300 border-amber-500/30';
      case 'medium':
        return 'bg-yellow-500/10 text-yellow-300 border-yellow-500/25';
      case 'low':
        return 'bg-blue-500/10 text-blue-300 border-blue-500/25';
      case 'info':
        return 'bg-cyan-500/10 text-cyan-300 border-cyan-500/25';
      default:
        return 'bg-slate-800/80 text-slate-300 border-slate-700/80';
    }
  };

  const dotColor =
    variant === 'critical' || variant === 'attack'
      ? 'bg-rose-400'
      : variant === 'high'
      ? 'bg-amber-400'
      : variant === 'medium'
      ? 'bg-yellow-400'
      : variant === 'low'
      ? 'bg-blue-400'
      : variant === 'info'
      ? 'bg-cyan-400'
      : variant === 'normal'
      ? 'bg-emerald-400'
      : 'bg-slate-400';

  const sizeClasses =
    size === 'sm'
      ? 'px-2 py-0.5 text-[10px] font-semibold tracking-wide'
      : 'px-2.5 py-0.5 text-[11px] font-semibold tracking-wide';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border uppercase ${sizeClasses} ${getStyles()}`}
    >
      {pulse ? (
        <span className="relative flex h-1.5 w-1.5">
          <span
            className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${dotColor}`}
          />
          <span className={`relative inline-flex rounded-full h-1.5 w-1.5 ${dotColor}`} />
        </span>
      ) : (
        <span className={`h-1.5 w-1.5 rounded-full ${dotColor} opacity-80`} />
      )}
      {children}
    </span>
  );
};
