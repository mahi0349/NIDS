import React from 'react';
import { LucideIcon } from 'lucide-react';
import { Skeleton } from './Skeleton';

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

const VARIANT_STYLES = {
  emerald: {
    topBar: 'from-emerald-500/80 via-emerald-400/40 to-transparent',
    glow: 'bg-emerald-500/5',
    iconBox: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25',
  },
  rose: {
    topBar: 'from-rose-500/80 via-rose-400/40 to-transparent',
    glow: 'bg-rose-500/5',
    iconBox: 'bg-rose-500/10 text-rose-400 border-rose-500/25',
  },
  amber: {
    topBar: 'from-amber-500/80 via-amber-400/40 to-transparent',
    glow: 'bg-amber-500/5',
    iconBox: 'bg-amber-500/10 text-amber-400 border-amber-500/25',
  },
  cyan: {
    topBar: 'from-cyan-500/80 via-cyan-400/40 to-transparent',
    glow: 'bg-cyan-500/5',
    iconBox: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/25',
  },
  violet: {
    topBar: 'from-violet-500/80 via-violet-400/40 to-transparent',
    glow: 'bg-violet-500/5',
    iconBox: 'bg-violet-500/10 text-violet-400 border-violet-500/25',
  },
  blue: {
    topBar: 'from-blue-500/80 via-blue-400/40 to-transparent',
    glow: 'bg-blue-500/5',
    iconBox: 'bg-blue-500/10 text-blue-400 border-blue-500/25',
  },
};

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  subtitle,
  icon: Icon,
  trend,
  variant = 'blue',
  loading = false,
}) => {
  const styles = VARIANT_STYLES[variant] || VARIANT_STYLES.blue;

  return (
    <div className="soc-card-interactive relative overflow-hidden rounded-xl p-4 sm:p-5">
      {/* Subtle top accent hairline */}
      <div className={`absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r ${styles.topBar}`} />
      <div className={`pointer-events-none absolute -right-6 -top-6 h-20 w-20 rounded-full blur-2xl ${styles.glow}`} />

      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="truncate text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-400">
            {title}
          </p>
          {loading ? (
            <div className="mt-2 space-y-2">
              <Skeleton className="h-7 w-24" />
              <Skeleton className="h-3 w-20" />
            </div>
          ) : (
            <>
              <h3 className="mt-1.5 font-mono text-2xl font-bold tracking-tight text-white tabular-nums">
                {value}
              </h3>
              {subtitle && (
                <p className="mt-1 truncate text-[11px] text-slate-400">{subtitle}</p>
              )}
            </>
          )}
        </div>
        <div className={`shrink-0 rounded-lg border p-2.5 ${styles.iconBox}`}>
          <Icon className="h-4 w-4" />
        </div>
      </div>

      {trend && !loading && (
        <div className="mt-3 flex items-center gap-1.5 border-t border-slate-800/60 pt-2.5 text-[11px]">
          <span
            className={`font-mono font-semibold ${
              trend.isPositive ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            {trend.isPositive ? '+' : '-'}
            {Math.abs(trend.value)}%
          </span>
          <span className="text-slate-500">vs previous window</span>
        </div>
      )}
    </div>
  );
};
