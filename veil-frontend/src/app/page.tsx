'use client';

import { Bot, Activity, ShieldCheck, ShieldOff, KeyRound, AlertTriangle } from 'lucide-react';
import { MetricCard } from '@/components/ui/MetricCard';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { mockLiveEvents, mockAgents, mockPolicies } from '@/lib/mock-data';
import { formatRelativeTime, cn } from '@/lib/utils';

const eventDotColor: Record<string, string> = {
  critical: 'bg-red-400',
  warning: 'bg-amber-400',
  success: 'bg-emerald-400',
  info: 'bg-cyan-400',
};

const policyActionColors: Record<string, string> = {
  BLOCK: 'bg-red-500/15 text-red-400 border-red-500/25',
  REQUIRE_APPROVAL: 'bg-amber-500/15 text-amber-400 border-amber-500/25',
  MASK: 'bg-purple-500/15 text-purple-400 border-purple-500/25',
  LOG_ONLY: 'bg-zinc-500/15 text-zinc-400 border-zinc-500/25',
  ALLOW: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/25',
  SIMULATE: 'bg-cyan-500/15 text-cyan-400 border-cyan-500/25',
};

export default function OverviewPage() {
  const highRiskAgents = mockAgents.filter((a) => a.riskScore >= 60);

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-semibold text-zinc-100 tracking-tight">Overview</h1>
        <p className="text-sm text-zinc-500 mt-1">Runtime control for every AI agent action</p>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <MetricCard label="Active Agents" value={7} icon={Bot} accent="cyan" />
        <MetricCard label="Runtime Sessions" value={24} icon={Activity} accent="cyan" />
        <MetricCard label="Pending Approvals" value={9} icon={ShieldCheck} accent="amber" />
        <MetricCard label="Risky Actions Blocked" value={318} icon={ShieldOff} accent="red" />
        <MetricCard label="Secrets Protected" value={1204} icon={KeyRound} accent="emerald" />
        <MetricCard label="Prompt Injections" value={43} icon={AlertTriangle} accent="red" />
      </div>

      {/* Two-column layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Live Security Feed */}
        <div className="lg:col-span-2 bg-zinc-950 border border-zinc-800/50 rounded-lg">
          <div className="px-5 py-4 border-b border-zinc-800/50">
            <h2 className="text-sm font-medium text-zinc-300">Live Security Feed</h2>
          </div>
          <div className="max-h-[420px] overflow-y-auto divide-y divide-zinc-800/30">
            {mockLiveEvents.map((event) => (
              <div key={event.id} className="px-5 py-3 flex items-start gap-3 hover:bg-zinc-900/50 transition-colors">
                <span className={cn('mt-1.5 w-2 h-2 rounded-full flex-shrink-0', eventDotColor[event.type] || 'bg-zinc-500')} />
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-zinc-300 leading-relaxed">{event.message}</p>
                  <p className="text-xs text-zinc-600 mt-1">{formatRelativeTime(event.timestamp)}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* High-Risk Agents */}
        <div className="bg-zinc-950 border border-zinc-800/50 rounded-lg">
          <div className="px-5 py-4 border-b border-zinc-800/50">
            <h2 className="text-sm font-medium text-zinc-300">High-Risk Agents</h2>
          </div>
          <div className="divide-y divide-zinc-800/30">
            {highRiskAgents.map((agent) => (
              <div key={agent.id} className="px-5 py-3.5 hover:bg-zinc-900/50 transition-colors">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-sm font-medium text-zinc-200">{agent.name}</span>
                  <span
                    className={cn(
                      'text-sm font-semibold tabular-nums',
                      agent.riskScore >= 80 ? 'text-red-400' : agent.riskScore >= 60 ? 'text-amber-400' : 'text-zinc-400'
                    )}
                  >
                    {agent.riskScore}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <StatusBadge status={agent.status} />
                  <span className="text-xs text-zinc-600">{agent.environment}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Policy Enforcement Summary */}
      <div className="bg-zinc-950 border border-zinc-800/50 rounded-lg">
        <div className="px-5 py-4 border-b border-zinc-800/50">
          <h2 className="text-sm font-medium text-zinc-300">Policy Enforcement Summary</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-zinc-800/50">
                <th className="text-left px-5 py-3 text-xs font-medium text-zinc-500 uppercase tracking-wider">Name</th>
                <th className="text-left px-5 py-3 text-xs font-medium text-zinc-500 uppercase tracking-wider">Action</th>
                <th className="text-left px-5 py-3 text-xs font-medium text-zinc-500 uppercase tracking-wider">Trigger Count</th>
                <th className="text-left px-5 py-3 text-xs font-medium text-zinc-500 uppercase tracking-wider">Enabled</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/30">
              {mockPolicies.map((policy) => (
                <tr key={policy.id} className="hover:bg-zinc-900/50 transition-colors">
                  <td className="px-5 py-3 text-zinc-300">{policy.name}</td>
                  <td className="px-5 py-3">
                    <span
                      className={cn(
                        'inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border',
                        policyActionColors[policy.action] || 'bg-zinc-500/15 text-zinc-400 border-zinc-500/25'
                      )}
                    >
                      {policy.action}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-zinc-400 tabular-nums">{policy.triggerCount.toLocaleString()}</td>
                  <td className="px-5 py-3">
                    <div
                      className={cn(
                        'w-9 h-5 rounded-full relative transition-colors',
                        policy.enabled ? 'bg-emerald-500/30' : 'bg-zinc-700/50'
                      )}
                    >
                      <div
                        className={cn(
                          'absolute top-0.5 w-4 h-4 rounded-full transition-all',
                          policy.enabled ? 'left-[18px] bg-emerald-400' : 'left-0.5 bg-zinc-500'
                        )}
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
