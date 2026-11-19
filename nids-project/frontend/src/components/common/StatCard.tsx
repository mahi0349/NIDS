import React from 'react';
import { LucideIcon } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  trend?: {
    value: number;
    isPositive: boolean;
  };
  variant?: 'blue' | 'emerald' | 'rose' | 'amber' | 'cyan' | 'violet';
  loading?: boolean;
}

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  subtitle,
  icon: Icon,
  trend,
  variant = 'blue',
  loading = false,
}) => {
  const getGradient = () => {
    switch (variant) {
      case 'emerald':
        return 'from-emerald-500/10 to-transparent border-emerald-500/20 text-emerald-400';
      case 'rose':
        return 'from-rose-500/10 to-transparent border-rose-500/20 text-rose-400';
      case 'amber':
        return 'from-amber-500/10 to-transparent border-amber-500/20 text-amber-400';
      case 'cyan':
        return 'from-cyan-500/10 to-transparent border-cyan-500/20 text-cyan-400';
      case 'violet':
        return 'from-violet-500/10 to-transparent border-violet-500/20 text-violet-400';
      default:
        return 'from-blue-500/10 to-transparent border-blue-500/20 text-blue-400';
    }
  };

  const getIconBg = () => {
    switch (variant) {
      case 'emerald':
        return 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30';
      case 'rose':
        return 'bg-rose-500/10 text-rose-400 border border-rose-500/30';
      case 'amber':
        return 'bg-amber-500/10 text-amber-400 border border-amber-500/30';
      case 'cyan':
        return 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/30';
      case 'violet':
        return 'bg-violet-500/10 text-violet-400 border border-violet-500/30';
      default:
        return 'bg-blue-500/10 text-blue-400 border border-blue-500/30';
    }
  };

  return (
    <div
      className={`relative overflow-hidden rounded-xl border bg-gradient-to-br bg-[#111726] p-5 transition-all duration-200 hover:border-slate-700 hover:shadow-lg ${getGradient()}`}
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">{title}</p>
          {loading ? (
            <div className="mt-2 h-8 w-24 animate-pulse rounded bg-slate-800" />
          ) : (
            <h3 className="mt-1 text-2xl font-bold tracking-tight text-white font-mono">{value}</h3>
          )}
          {subtitle && <p className="mt-1 text-xs text-slate-400">{subtitle}</p>}
        </div>
        <div className={`rounded-lg p-2.5 ${getIconBg()}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
      {trend && (
        <div className="mt-3 flex items-center gap-1.5 text-xs">
          <span
            className={`font-semibold ${
              trend.isPositive ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            {trend.isPositive ? '+' : '-'}{Math.abs(trend.value)}%
          </span>
          <span className="text-slate-500">from previous period</span>
        </div>
      )}
    </div>
  );
};
