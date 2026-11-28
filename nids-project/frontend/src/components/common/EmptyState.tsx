import React from 'react';
import { LucideIcon } from 'lucide-react';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: React.ReactNode;
  compact?: boolean;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon: Icon,
  title,
  description,
  action,
  compact = false,
}) => {
  return (
    <div
      className={`flex flex-col items-center justify-center text-center ${
        compact ? 'py-8 px-4' : 'py-14 px-6'
      }`}
    >
      <div className="relative mb-3.5">
        <div className="absolute inset-0 rounded-full bg-cyan-500/10 blur-xl" />
        <div className="relative flex h-12 w-12 items-center justify-center rounded-2xl border border-slate-800 bg-[#0b101c] text-slate-400 shadow-inner">
          <Icon className="h-5 w-5 text-cyan-400/80" />
        </div>
      </div>
      <h4 className="text-sm font-semibold text-slate-200">{title}</h4>
      <p className="mt-1 max-w-sm text-xs leading-relaxed text-slate-400">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
};
