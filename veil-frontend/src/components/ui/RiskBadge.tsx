'use client';
import { cn } from '@/lib/utils';

const riskConfig = {
  critical: { label: 'Critical', bg: 'bg-transparent', text: 'text-[var(--accent)]', border: 'border-[var(--accent)]', dot: 'bg-[var(--accent)]' },
  high: { label: 'High', bg: 'bg-transparent', text: 'text-[var(--danger)]', border: 'border-[var(--danger)]/50', dot: 'bg-[var(--danger)]' },
  medium: { label: 'Medium', bg: 'bg-transparent', text: 'text-[var(--warning)]', border: 'border-[var(--warning)]/50', dot: 'bg-[var(--warning)]' },
  low: { label: 'Low', bg: 'bg-transparent', text: 'text-[var(--success)]', border: 'border-[var(--success)]/50', dot: 'bg-[var(--success)]' },
};

export function RiskBadge({ level, showDot = true }: { level: string; showDot?: boolean }) {
  const config = riskConfig[level as keyof typeof riskConfig] || riskConfig.low;
  return (
    <span className={cn('inline-flex items-center gap-1.5 border px-2 py-1 font-mono text-[11px] font-semibold uppercase leading-none', config.bg, config.text, config.border)}>
      {showDot && <span className={cn('h-1.5 w-1.5 rounded-full', config.dot)} />}
      {config.label}
    </span>
  );
}
