'use client';

import { useState, useMemo } from 'react';
import { mockAuditEvents } from '@/lib/mock-data';
import { formatTimestamp } from '@/lib/utils';
import { RiskBadge } from '@/components/ui/RiskBadge';
import { StatusBadge } from '@/components/ui/StatusBadge';
import {
  Bot,
  User,
  Server,
  Search,
  X,
  ArrowRight,
  FileText,
} from 'lucide-react';
import type { AuditEvent } from '@/lib/types';

const riskLevels = ['all', 'critical', 'high', 'medium', 'low'] as const;
const decisions = [
  'all',
  'allowed',
  'blocked',
  'approved',
  'rejected',
  'masked',
] as const;

const actorIcons: Record<string, typeof Bot> = {
  agent: Bot,
  human: User,
  system: Server,
};

export default function AuditPage() {
  const [riskFilter, setRiskFilter] = useState<string>('all');
  const [decisionFilter, setDecisionFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    return mockAuditEvents.filter((evt) => {
      if (riskFilter !== 'all' && evt.riskLevel !== riskFilter) return false;
      if (decisionFilter !== 'all' && evt.decision !== decisionFilter)
        return false;
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        if (
          !evt.agentName.toLowerCase().includes(q) &&
          !evt.action.toLowerCase().includes(q) &&
          !evt.actorName.toLowerCase().includes(q)
        )
          return false;
      }
      return true;
    });
  }, [riskFilter, decisionFilter, searchQuery]);

  const selectedEvent: AuditEvent | undefined = useMemo(
    () => mockAuditEvents.find((e) => e.id === selectedEventId),
    [selectedEventId]
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-semibold text-zinc-100">Audit Log</h1>
        <p className="mt-1 text-sm text-zinc-400">
          Complete forensic trail of all agent activity
        </p>
      </div>

      {/* Filters */}
      <div className="space-y-3">
        {/* Risk Level */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-zinc-500 w-20 shrink-0">
            Risk Level
          </span>
          {riskLevels.map((level) => (
            <button
              key={level}
              onClick={() => setRiskFilter(level)}
              className={`px-3 py-1 rounded text-xs font-medium transition-colors ${
                riskFilter === level
                  ? 'bg-zinc-100 text-zinc-900'
                  : 'bg-zinc-800/60 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-300'
              }`}
            >
              {level.charAt(0).toUpperCase() + level.slice(1)}
            </button>
          ))}
        </div>

        {/* Decision */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-zinc-500 w-20 shrink-0">Decision</span>
          {decisions.map((d) => (
            <button
              key={d}
              onClick={() => setDecisionFilter(d)}
              className={`px-3 py-1 rounded text-xs font-medium transition-colors ${
                decisionFilter === d
                  ? 'bg-zinc-100 text-zinc-900'
                  : 'bg-zinc-800/60 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-300'
              }`}
            >
              {d.charAt(0).toUpperCase() + d.slice(1)}
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
          <input
            type="text"
            placeholder="Search agent, actor, or action..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 rounded-lg bg-zinc-900 border border-zinc-800/50 text-sm text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-zinc-700"
          />
        </div>
      </div>

      {/* Table + Detail Drawer layout */}
      <div className="flex gap-0">
        {/* Table */}
        <div
          className={`transition-all duration-300 ${selectedEvent ? 'w-3/5' : 'w-full'}`}
        >
          <div className="overflow-x-auto rounded-lg border border-zinc-800/50">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-zinc-800/50 bg-zinc-900/50">
                  <th className="text-left px-4 py-3 text-xs font-medium text-zinc-500 uppercase tracking-wider">
                    Timestamp
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-zinc-500 uppercase tracking-wider">
                    Actor
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-zinc-500 uppercase tracking-wider">
                    Agent
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-zinc-500 uppercase tracking-wider">
                    Action
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-zinc-500 uppercase tracking-wider">
                    Target
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-zinc-500 uppercase tracking-wider">
                    Decision
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-zinc-500 uppercase tracking-wider">
                    Risk
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-zinc-500 uppercase tracking-wider">
                    Policy
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/40">
                {filtered.map((evt) => {
                  const ActorIcon = actorIcons[evt.actorType] || Server;
                  const isSelected = evt.id === selectedEventId;
                  return (
                    <tr
                      key={evt.id}
                      onClick={() =>
                        setSelectedEventId(isSelected ? null : evt.id)
                      }
                      className={`cursor-pointer transition-colors ${
                        isSelected
                          ? 'bg-zinc-800/60'
                          : 'hover:bg-zinc-900/80 bg-zinc-950'
                      }`}
                    >
                      <td className="px-4 py-3 text-xs text-zinc-400 whitespace-nowrap">
                        {formatTimestamp(evt.timestamp)}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <ActorIcon className="h-3.5 w-3.5 text-zinc-500" />
                          <span className="text-xs text-zinc-300">
                            {evt.actorName}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-zinc-300 whitespace-nowrap">
                        {evt.agentName}
                      </td>
                      <td className="px-4 py-3 text-xs text-zinc-300 max-w-[200px] truncate">
                        {evt.action}
                      </td>
                      <td className="px-4 py-3 text-xs text-zinc-400 whitespace-nowrap">
                        <span className="text-zinc-500">
                          {evt.targetSystem}
                        </span>
                        <ArrowRight className="inline h-3 w-3 mx-1 text-zinc-600" />
                        <span>{evt.targetResource}</span>
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={evt.decision} />
                      </td>
                      <td className="px-4 py-3">
                        <RiskBadge level={evt.riskLevel} />
                      </td>
                      <td className="px-4 py-3 text-xs text-zinc-500 font-mono whitespace-nowrap">
                        {evt.policyMatched || '-'}
                      </td>
                    </tr>
                  );
                })}
                {filtered.length === 0 && (
                  <tr>
                    <td
                      colSpan={8}
                      className="px-4 py-12 text-center text-sm text-zinc-500"
                    >
                      No events match your filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Detail Drawer */}
        {selectedEvent && (
          <div className="w-2/5 ml-4 shrink-0">
            <div className="sticky top-4 rounded-lg border border-zinc-800/50 bg-zinc-950 p-5 space-y-5 max-h-[calc(100vh-8rem)] overflow-y-auto">
              {/* Header */}
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2">
                  <FileText className="h-4 w-4 text-zinc-500" />
                  <h3 className="text-sm font-semibold text-zinc-100">
                    Event Details
                  </h3>
                </div>
                <button
                  onClick={() => setSelectedEventId(null)}
                  className="p-1 rounded hover:bg-zinc-800 transition-colors"
                >
                  <X className="h-4 w-4 text-zinc-500" />
                </button>
              </div>

              {/* Event ID */}
              <div>
                <p className="text-[11px] text-zinc-500 uppercase tracking-wider mb-1">
                  Event ID
                </p>
                <p className="text-xs font-mono text-zinc-300">
                  {selectedEvent.id}
                </p>
              </div>

              {/* Timestamp */}
              <div>
                <p className="text-[11px] text-zinc-500 uppercase tracking-wider mb-1">
                  Timestamp
                </p>
                <p className="text-xs text-zinc-300">
                  {formatTimestamp(selectedEvent.timestamp)}
                </p>
              </div>

              {/* Actor */}
              <div>
                <p className="text-[11px] text-zinc-500 uppercase tracking-wider mb-1">
                  Actor
                </p>
                <div className="flex items-center gap-2">
                  {(() => {
                    const Icon = actorIcons[selectedEvent.actorType] || Server;
                    return <Icon className="h-3.5 w-3.5 text-zinc-400" />;
                  })()}
                  <span className="text-xs text-zinc-300">
                    {selectedEvent.actorName}
                  </span>
                  <span className="text-[10px] text-zinc-500 bg-zinc-800 px-1.5 py-0.5 rounded">
                    {selectedEvent.actorType}
                  </span>
                </div>
              </div>

              {/* Agent */}
              <div>
                <p className="text-[11px] text-zinc-500 uppercase tracking-wider mb-1">
                  Agent
                </p>
                <p className="text-xs text-zinc-300">
                  {selectedEvent.agentName}
                </p>
              </div>

              {/* Action */}
              <div>
                <p className="text-[11px] text-zinc-500 uppercase tracking-wider mb-1">
                  Action
                </p>
                <p className="text-xs text-zinc-300">{selectedEvent.action}</p>
              </div>

              {/* Target */}
              <div>
                <p className="text-[11px] text-zinc-500 uppercase tracking-wider mb-1">
                  Target
                </p>
                <p className="text-xs text-zinc-300">
                  {selectedEvent.targetSystem} &rarr;{' '}
                  {selectedEvent.targetResource}
                </p>
              </div>

              {/* Decision & Risk */}
              <div className="flex items-center gap-3">
                <div>
                  <p className="text-[11px] text-zinc-500 uppercase tracking-wider mb-1">
                    Decision
                  </p>
                  <StatusBadge status={selectedEvent.decision} />
                </div>
                <div>
                  <p className="text-[11px] text-zinc-500 uppercase tracking-wider mb-1">
                    Risk
                  </p>
                  <RiskBadge level={selectedEvent.riskLevel} />
                </div>
              </div>

              {/* Approved By */}
              {selectedEvent.approvedBy && (
                <div>
                  <p className="text-[11px] text-zinc-500 uppercase tracking-wider mb-1">
                    Approved / Reviewed By
                  </p>
                  <p className="text-xs text-zinc-300">
                    {selectedEvent.approvedBy}
                  </p>
                </div>
              )}

              {/* Policy Matched */}
              {selectedEvent.policyMatched && (
                <div>
                  <p className="text-[11px] text-zinc-500 uppercase tracking-wider mb-1">
                    Policy Matched
                  </p>
                  <p className="text-xs font-mono text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2 py-1 rounded inline-block">
                    {selectedEvent.policyMatched}
                  </p>
                </div>
              )}

              {/* Source Instruction */}
              {selectedEvent.sourceInstruction && (
                <div>
                  <p className="text-[11px] text-zinc-500 uppercase tracking-wider mb-1">
                    Source Instruction
                  </p>
                  <pre className="text-xs font-mono text-zinc-300 bg-zinc-900 border border-zinc-800/50 rounded-md p-3 whitespace-pre-wrap">
                    {selectedEvent.sourceInstruction}
                  </pre>
                </div>
              )}

              {/* Details */}
              <div>
                <p className="text-[11px] text-zinc-500 uppercase tracking-wider mb-1">
                  Details
                </p>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  {selectedEvent.details}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
