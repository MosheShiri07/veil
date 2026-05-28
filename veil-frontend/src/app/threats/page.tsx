'use client';

import { useState } from 'react';
import { AlertTriangle, Shield, CheckCircle, XCircle, ChevronDown, ChevronRight } from 'lucide-react';
import { mockThreats } from '@/lib/mock-data';
import { cn, formatRelativeTime } from '@/lib/utils';
import { RiskBadge } from '@/components/ui/RiskBadge';
import { StatusBadge } from '@/components/ui/StatusBadge';

export default function ThreatsPage() {
  const [expandedThreatId, setExpandedThreatId] = useState<string | null>(null);

  const totalThreats = mockThreats.length;
  const activeThreats = mockThreats.filter((t) => t.status === 'active').length;
  const mitigatedThreats = mockThreats.filter((t) => t.status === 'mitigated').length;
  const criticalThreats = mockThreats.filter((t) => t.severity === 'critical').length;

  const stats = [
    { label: 'Total Threats', value: totalThreats, icon: Shield, color: 'text-zinc-400', bg: 'bg-zinc-500/10', border: 'border-zinc-500/20' },
    { label: 'Active', value: activeThreats, icon: AlertTriangle, color: 'text-red-400', bg: 'bg-red-500/10', border: 'border-red-500/20' },
    { label: 'Mitigated', value: mitigatedThreats, icon: CheckCircle, color: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20' },
    { label: 'Critical', value: criticalThreats, icon: XCircle, color: 'text-red-400', bg: 'bg-red-500/10', border: 'border-red-500/20' },
  ];

  function toggleExpand(id: string) {
    setExpandedThreatId((prev) => (prev === id ? null : id));
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-semibold text-zinc-100">Threat Detection</h1>
        <p className="text-sm text-zinc-500 mt-1">Monitor and investigate prompt injection attempts and data exfiltration</p>
      </div>

      {/* Stats Bar */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {stats.map((stat) => (
          <div key={stat.label} className={cn('rounded-lg border p-4 flex items-center gap-3', stat.bg, stat.border)}>
            <stat.icon className={cn('w-5 h-5 flex-shrink-0', stat.color)} />
            <div>
              <p className="text-2xl font-semibold text-zinc-100">{stat.value}</p>
              <p className="text-xs text-zinc-500">{stat.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Threat Feed */}
      <div className="space-y-3">
        {mockThreats.map((threat) => {
          const isExpanded = expandedThreatId === threat.id;
          const borderAccent =
            threat.severity === 'critical'
              ? 'border-l-red-500/60'
              : threat.severity === 'high'
                ? 'border-l-amber-500/60'
                : 'border-l-zinc-700/60';

          return (
            <div
              key={threat.id}
              className={cn(
                'bg-zinc-950 border border-zinc-800/50 rounded-lg overflow-hidden transition-colors hover:border-zinc-700/50 border-l-2',
                borderAccent
              )}
            >
              {/* Clickable header area */}
              <button
                onClick={() => toggleExpand(threat.id)}
                className="w-full text-left p-5 focus:outline-none"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0 space-y-2">
                    {/* Top row */}
                    <div className="flex items-center gap-3 flex-wrap">
                      {isExpanded ? (
                        <ChevronDown className="w-4 h-4 text-zinc-500 flex-shrink-0" />
                      ) : (
                        <ChevronRight className="w-4 h-4 text-zinc-500 flex-shrink-0" />
                      )}
                      <h3 className="text-sm font-semibold text-zinc-100">{threat.type}</h3>
                      <RiskBadge level={threat.severity} />
                      <StatusBadge status={threat.status} />
                    </div>

                    {/* Summary row */}
                    <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-zinc-500 pl-7">
                      <span>Source: <span className="text-zinc-300">{threat.source}</span></span>
                      <span>Detected In: <span className="text-zinc-300">{threat.detectedIn}</span></span>
                      <span>Agent: <span className="text-zinc-300">{threat.agentInvolved}</span></span>
                      <span>{formatRelativeTime(threat.createdAt)}</span>
                    </div>
                  </div>
                </div>
              </button>

              {/* Expanded detail */}
              {isExpanded && (
                <div className="px-5 pb-5 space-y-4 border-t border-zinc-800/50 pt-4 ml-7">
                  {/* Description */}
                  <div>
                    <p className="text-xs font-medium text-zinc-500 mb-1">Description</p>
                    <p className="text-sm text-zinc-300">{threat.description}</p>
                  </div>

                  {/* Payload */}
                  {threat.payload && (
                    <div>
                      <p className="text-xs font-medium text-zinc-500 mb-1">Payload</p>
                      <pre className="p-3 rounded-lg bg-zinc-900 border border-zinc-800 font-mono text-sm text-red-400/80 whitespace-pre-wrap break-all">
                        {threat.payload}
                      </pre>
                    </div>
                  )}

                  {/* Recommended Action */}
                  <div>
                    <p className="text-xs font-medium text-zinc-500 mb-1">Recommended Action</p>
                    <p className="text-sm text-zinc-300">{threat.recommendedAction}</p>
                  </div>

                  {/* Action Taken */}
                  <div className="flex items-center gap-2">
                    <p className="text-xs font-medium text-zinc-500">Action Taken:</p>
                    <StatusBadge status={threat.actionTaken} />
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
