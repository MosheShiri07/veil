'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Bot, Filter } from 'lucide-react';
import { mockAgents } from '@/lib/mock-data';
import { RiskBadge } from '@/components/ui/RiskBadge';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { formatRelativeTime, cn } from '@/lib/utils';
import type { Environment, AgentStatus } from '@/lib/types';

export default function AgentsPage() {
  const [envFilter, setEnvFilter] = useState<Environment | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<AgentStatus | 'all'>('all');
  const [riskFilter, setRiskFilter] = useState<'all' | 'high' | 'medium' | 'low'>('all');

  const filtered = mockAgents.filter((a) => {
    if (envFilter !== 'all' && a.environment !== envFilter) return false;
    if (statusFilter !== 'all' && a.status !== statusFilter) return false;
    if (riskFilter === 'high' && a.riskScore < 70) return false;
    if (riskFilter === 'medium' && (a.riskScore < 40 || a.riskScore >= 70)) return false;
    if (riskFilter === 'low' && a.riskScore >= 40) return false;
    return true;
  });

  const FilterBtn = ({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) => (
    <button
      onClick={onClick}
      className={cn(
        'px-3 py-1.5 text-xs font-medium rounded transition-colors',
        active ? 'bg-zinc-700 text-zinc-100' : 'text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800/50'
      )}
    >
      {label}
    </button>
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-zinc-100 tracking-tight">Agent Registry</h1>
        <p className="text-sm text-zinc-500 mt-1">Manage and monitor all registered AI agents</p>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-6 bg-zinc-950 border border-zinc-800/50 rounded-lg px-5 py-3">
        <div className="flex items-center gap-2">
          <Filter className="w-3.5 h-3.5 text-zinc-500" />
          <span className="text-xs text-zinc-500 uppercase tracking-wider">Filters</span>
        </div>
        <div className="flex items-center gap-1">
          <span className="text-xs text-zinc-600 mr-1">Environment:</span>
          <FilterBtn label="All" active={envFilter === 'all'} onClick={() => setEnvFilter('all')} />
          <FilterBtn label="Production" active={envFilter === 'production'} onClick={() => setEnvFilter('production')} />
          <FilterBtn label="Staging" active={envFilter === 'staging'} onClick={() => setEnvFilter('staging')} />
          <FilterBtn label="Development" active={envFilter === 'development'} onClick={() => setEnvFilter('development')} />
        </div>
        <div className="flex items-center gap-1">
          <span className="text-xs text-zinc-600 mr-1">Status:</span>
          <FilterBtn label="All" active={statusFilter === 'all'} onClick={() => setStatusFilter('all')} />
          <FilterBtn label="Active" active={statusFilter === 'active'} onClick={() => setStatusFilter('active')} />
          <FilterBtn label="Idle" active={statusFilter === 'idle'} onClick={() => setStatusFilter('idle')} />
          <FilterBtn label="Suspended" active={statusFilter === 'suspended'} onClick={() => setStatusFilter('suspended')} />
        </div>
        <div className="flex items-center gap-1">
          <span className="text-xs text-zinc-600 mr-1">Risk:</span>
          <FilterBtn label="All" active={riskFilter === 'all'} onClick={() => setRiskFilter('all')} />
          <FilterBtn label="High" active={riskFilter === 'high'} onClick={() => setRiskFilter('high')} />
          <FilterBtn label="Medium" active={riskFilter === 'medium'} onClick={() => setRiskFilter('medium')} />
          <FilterBtn label="Low" active={riskFilter === 'low'} onClick={() => setRiskFilter('low')} />
        </div>
      </div>

      {/* Table */}
      <div className="bg-zinc-950 border border-zinc-800/50 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-zinc-900/50 border-b border-zinc-800/50">
                <th className="text-left px-5 py-3 text-xs font-medium text-zinc-500 uppercase tracking-wider">Agent</th>
                <th className="text-left px-5 py-3 text-xs font-medium text-zinc-500 uppercase tracking-wider">Status</th>
                <th className="text-left px-5 py-3 text-xs font-medium text-zinc-500 uppercase tracking-wider">Environment</th>
                <th className="text-left px-5 py-3 text-xs font-medium text-zinc-500 uppercase tracking-wider">Risk Score</th>
                <th className="text-left px-5 py-3 text-xs font-medium text-zinc-500 uppercase tracking-wider">Owner</th>
                <th className="text-right px-5 py-3 text-xs font-medium text-zinc-500 uppercase tracking-wider">Actions</th>
                <th className="text-right px-5 py-3 text-xs font-medium text-zinc-500 uppercase tracking-wider">Blocked</th>
                <th className="text-right px-5 py-3 text-xs font-medium text-zinc-500 uppercase tracking-wider">Pending</th>
                <th className="text-left px-5 py-3 text-xs font-medium text-zinc-500 uppercase tracking-wider">Last Active</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/30">
              {filtered.map((agent) => (
                <Link key={agent.id} href={`/agents/${agent.id}`} className="contents">
                  <tr className="hover:bg-zinc-900/50 transition-colors cursor-pointer">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <Bot className="w-4 h-4 text-zinc-500" />
                        <div>
                          <div className="text-zinc-200 font-medium">{agent.name}</div>
                          <div className="text-xs text-zinc-600">{agent.type}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5"><StatusBadge status={agent.status} /></td>
                    <td className="px-5 py-3.5">
                      <span className="text-xs text-zinc-400 capitalize">{agent.environment}</span>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2">
                        <span className={cn(
                          'text-sm font-semibold tabular-nums',
                          agent.riskScore >= 80 ? 'text-red-400' : agent.riskScore >= 50 ? 'text-amber-400' : 'text-emerald-400'
                        )}>
                          {agent.riskScore}
                        </span>
                        <div className="w-16 h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                          <div
                            className={cn(
                              'h-full rounded-full',
                              agent.riskScore >= 80 ? 'bg-red-400' : agent.riskScore >= 50 ? 'bg-amber-400' : 'bg-emerald-400'
                            )}
                            style={{ width: `${agent.riskScore}%` }}
                          />
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-zinc-400">{agent.owner}</td>
                    <td className="px-5 py-3.5 text-right text-zinc-400 tabular-nums">{agent.totalActions.toLocaleString()}</td>
                    <td className="px-5 py-3.5 text-right">
                      <span className={cn('tabular-nums', agent.blockedActions > 0 ? 'text-red-400' : 'text-zinc-500')}>
                        {agent.blockedActions}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <span className={cn('tabular-nums', agent.pendingApprovals > 0 ? 'text-amber-400' : 'text-zinc-500')}>
                        {agent.pendingApprovals}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-zinc-500 text-xs">{formatRelativeTime(agent.lastActivity)}</td>
                  </tr>
                </Link>
              ))}
            </tbody>
          </table>
        </div>
        {filtered.length === 0 && (
          <div className="px-5 py-12 text-center text-zinc-600 text-sm">No agents match the selected filters.</div>
        )}
      </div>
    </div>
  );
}
