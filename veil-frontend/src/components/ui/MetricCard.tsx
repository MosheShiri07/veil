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
    cyan: 'text-[var(--accent)]',
    red: 'text-[var(--danger)]',
    amber: 'text-[var(--warning)]',
    emerald: 'text-[var(--success)]',
  };
  return (
    <div className="group relative border bg-[var(--card)] p-5 transition-colors hover:border-[var(--accent)]">
      <div className="absolute left-0 top-0 h-1 w-12 bg-[var(--accent)] opacity-0 transition-opacity group-hover:opacity-100" />
      <div className="mb-5 flex items-center justify-between">
        <span className="veil-label">{label}</span>
        <Icon className={cn('h-4 w-4', accentColors[accent])} strokeWidth={1.5} />
      </div>
      <div className="flex items-end gap-2">
        <span className="font-mono text-5xl font-black leading-none text-[var(--foreground)]">{typeof value === 'number' ? value.toLocaleString() : value}</span>
        {trend && (
          <span className={cn('mb-1 font-mono text-xs font-semibold', trendDirection === 'up' ? 'text-[var(--danger)]' : 'text-[var(--success)]')}>
            {trendDirection === 'up' ? '+' : ''}{trend}
          </span>
        )}
      </div>
    </div>
  );
}
