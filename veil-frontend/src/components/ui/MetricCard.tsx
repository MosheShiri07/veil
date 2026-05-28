'use client';
import { cn } from '@/lib/utils';
import { LucideIcon } from 'lucide-react';

export function MetricCard({ label, value, icon: Icon, trend, trendDirection, accent = 'cyan' }: {
  label: string;
  value: string | number;
  icon: LucideIcon;
  trend?: string;
  trendDirection?: 'up' | 'down';
  accent?: 'cyan' | 'red' | 'amber' | 'emerald';
}) {
  const accentColors = {
    cyan: 'text-cyan-400',
    red: 'text-red-400',
    amber: 'text-amber-400',
    emerald: 'text-emerald-400',
  };
  return (
    <div className="bg-zinc-950 border border-zinc-800/50 rounded-lg p-5 hover:border-zinc-700/50 transition-colors">
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-medium text-zinc-500 uppercase tracking-wider">{label}</span>
        <Icon className={cn('w-4 h-4', accentColors[accent])} />
      </div>
      <div className="flex items-end gap-2">
        <span className="text-2xl font-semibold text-zinc-100 tracking-tight">{typeof value === 'number' ? value.toLocaleString() : value}</span>
        {trend && (
          <span className={cn('text-xs font-medium mb-0.5', trendDirection === 'up' ? 'text-red-400' : 'text-emerald-400')}>
            {trendDirection === 'up' ? '+' : ''}{trend}
          </span>
        )}
      </div>
    </div>
  );
}
