'use client';

import { Wrench } from 'lucide-react';
import { mockTools } from '@/lib/mock-data';
import { ToolCategory } from '@/lib/types';
import { cn, formatRelativeTime } from '@/lib/utils';
import { RiskBadge } from '@/components/ui/RiskBadge';
import { StatusBadge } from '@/components/ui/StatusBadge';

const categoryColors: Record<ToolCategory, { bg: string; text: string; border: string }> = {
  SaaS: { bg: 'bg-blue-500/10', text: 'text-blue-400', border: 'border-blue-500/20' },
  API: { bg: 'bg-violet-500/10', text: 'text-violet-400', border: 'border-violet-500/20' },
  Database: { bg: 'bg-amber-500/10', text: 'text-amber-400', border: 'border-amber-500/20' },
  Browser: { bg: 'bg-pink-500/10', text: 'text-pink-400', border: 'border-pink-500/20' },
  MCP: { bg: 'bg-cyan-500/10', text: 'text-cyan-400', border: 'border-cyan-500/20' },
  CLI: { bg: 'bg-emerald-500/10', text: 'text-emerald-400', border: 'border-emerald-500/20' },
};

function ConnectionDot({ status }: { status: string }) {
  const color =
    status === 'connected'
      ? 'bg-emerald-400'
      : status === 'pending'
        ? 'bg-amber-400'
        : 'bg-red-400';
  return (
    <span className={cn('w-2 h-2 rounded-full flex-shrink-0', color, status === 'connected' && 'animate-pulse')} />
  );
}

export default function ToolsPage() {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-semibold text-zinc-100">Tool & Integration Control</h1>
        <p className="text-sm text-zinc-500 mt-1">Manage connected systems and agent access</p>
      </div>

      {/* Tool Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {mockTools.map((tool) => {
          const catConfig = categoryColors[tool.category];
          return (
            <div
              key={tool.id}
              className="bg-zinc-950 border border-zinc-800/50 rounded-lg p-5 hover:border-zinc-700/50 transition-colors space-y-4"
            >
              {/* Top: Name + Category + Connection */}
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-center flex-shrink-0">
                    <Wrench className="w-4 h-4 text-zinc-500" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-zinc-100 truncate">{tool.name}</h3>
                    <span className={cn('inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium border mt-1', catConfig.bg, catConfig.text, catConfig.border)}>
                      {tool.category}
                    </span>
                  </div>
                </div>
                <ConnectionDot status={tool.status} />
              </div>

              {/* Risk + Status */}
              <div className="flex items-center gap-2">
                <RiskBadge level={tool.riskLevel} />
                <StatusBadge status={tool.status} />
              </div>

              {/* Permissions */}
              <div>
                <p className="text-[10px] uppercase tracking-wider text-zinc-500 font-medium mb-1.5">Permissions</p>
                <div className="flex flex-wrap gap-1">
                  {tool.permissions.map((perm) => (
                    <span key={perm} className="px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-[11px] text-zinc-400 font-mono">
                      {perm}
                    </span>
                  ))}
                </div>
              </div>

              {/* Agents Using */}
              <div>
                <p className="text-[10px] uppercase tracking-wider text-zinc-500 font-medium mb-1.5">Agents Using</p>
                <div className="flex flex-wrap gap-1">
                  {tool.agentsUsing.length > 0 ? (
                    tool.agentsUsing.map((agent) => (
                      <span key={agent} className="px-1.5 py-0.5 rounded bg-cyan-500/10 border border-cyan-500/20 text-[11px] text-cyan-400">
                        {agent}
                      </span>
                    ))
                  ) : (
                    <span className="text-[11px] text-zinc-600">No agents connected</span>
                  )}
                </div>
              </div>

              {/* Last Used */}
              <div className="text-xs text-zinc-500 pt-1 border-t border-zinc-800/50">
                Last Used: <span className="text-zinc-400">{formatRelativeTime(tool.lastUsed)}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
