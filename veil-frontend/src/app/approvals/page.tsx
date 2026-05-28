'use client';

import { useState, useEffect, useCallback } from 'react';
import { RiskBadge } from '@/components/ui/RiskBadge';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { mockActions } from '@/lib/mock-data';
import { formatTimestamp, cn } from '@/lib/utils';
import type { Action, ActionStatus } from '@/lib/types';

type FilterType = 'all' | 'pending_approval' | 'approved' | 'rejected';

const filterLabels: { key: FilterType; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'pending_approval', label: 'Pending' },
  { key: 'approved', label: 'Approved' },
  { key: 'rejected', label: 'Rejected' },
];

interface Toast {
  id: string;
  message: string;
  type: 'approved' | 'rejected';
}

export default function ApprovalsPage() {
  const [actions, setActions] = useState<Action[]>(mockActions);
  const [activeFilter, setActiveFilter] = useState<FilterType>('all');
  const [toasts, setToasts] = useState<Toast[]>([]);

  const pendingCount = actions.filter((a) => a.status === 'pending_approval').length;

  const filteredActions =
    activeFilter === 'all' ? actions : actions.filter((a) => a.status === activeFilter);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const handleDecision = (actionId: string, decision: 'approved' | 'rejected') => {
    setActions((prev) =>
      prev.map((a) => (a.id === actionId ? { ...a, status: decision as ActionStatus } : a))
    );
    const action = actions.find((a) => a.id === actionId);
    const toastId = `toast-${Date.now()}`;
    setToasts((prev) => [
      ...prev,
      {
        id: toastId,
        message: `${action?.agentName} — ${action?.actionType} ${decision === 'approved' ? 'approved' : 'rejected'}`,
        type: decision,
      },
    ]);
  };

  // Auto-dismiss toasts
  useEffect(() => {
    if (toasts.length === 0) return;
    const latest = toasts[toasts.length - 1];
    const timer = setTimeout(() => removeToast(latest.id), 3000);
    return () => clearTimeout(timer);
  }, [toasts, removeToast]);

  return (
    <div className="space-y-6">
      {/* Toast notifications */}
      <div className="fixed top-4 right-4 z-50 space-y-2">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={cn(
              'px-4 py-3 rounded-lg border text-sm font-medium shadow-lg animate-in fade-in slide-in-from-top-2',
              toast.type === 'approved'
                ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400'
                : 'bg-red-500/15 border-red-500/30 text-red-400'
            )}
          >
            {toast.message}
          </div>
        ))}
      </div>

      {/* Page Header */}
      <div className="flex items-center gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-zinc-100 tracking-tight">Approval Queue</h1>
          <p className="text-sm text-zinc-500 mt-1">Review and authorize pending agent actions</p>
        </div>
        {pendingCount > 0 && (
          <span className="ml-auto inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-500/15 text-amber-400 border border-amber-500/25 tabular-nums">
            {pendingCount} pending
          </span>
        )}
      </div>

      {/* Filter bar */}
      <div className="flex items-center gap-1 p-1 bg-zinc-900/50 rounded-lg border border-zinc-800/50 w-fit">
        {filterLabels.map((f) => (
          <button
            key={f.key}
            onClick={() => setActiveFilter(f.key)}
            className={cn(
              'px-4 py-1.5 rounded-md text-sm font-medium transition-colors',
              activeFilter === f.key
                ? 'bg-zinc-800 text-zinc-100 shadow-sm'
                : 'text-zinc-500 hover:text-zinc-300'
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Action cards */}
      <div className="space-y-4">
        {filteredActions.length === 0 && (
          <div className="bg-zinc-950 border border-zinc-800/50 rounded-lg p-12 text-center">
            <p className="text-sm text-zinc-500">No actions match the selected filter.</p>
          </div>
        )}

        {filteredActions.map((action) => (
          <div
            key={action.id}
            className="bg-zinc-950 border border-zinc-800/50 rounded-lg overflow-hidden"
          >
            {/* Card header */}
            <div className="px-5 py-4 border-b border-zinc-800/50 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <span className="text-sm font-medium text-zinc-200 truncate">{action.agentName}</span>
                <span className="text-xs text-zinc-600">|</span>
                <span className="text-sm text-zinc-400 truncate">{action.actionType}</span>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                <RiskBadge level={action.riskLevel} />
                <span className="text-xs text-zinc-600">{formatTimestamp(action.createdAt)}</span>
              </div>
            </div>

            {/* Card body */}
            <div className="px-5 py-4 space-y-4">
              {/* Target */}
              <div>
                <span className="text-xs font-medium text-zinc-500 uppercase tracking-wider">Target</span>
                <p className="text-sm text-zinc-300 mt-1">
                  {action.targetSystem} <span className="text-zinc-600 mx-1">&rarr;</span> {action.targetResource}
                </p>
              </div>

              {/* Source Instruction */}
              <div>
                <span className="text-xs font-medium text-zinc-500 uppercase tracking-wider">Source Instruction</span>
                <div className="mt-1 bg-zinc-900/70 border border-zinc-800/50 rounded-md px-3 py-2">
                  <code className="text-sm text-cyan-400/90 font-mono">{action.sourceInstruction}</code>
                </div>
              </div>

              {/* Explanation */}
              <div>
                <span className="text-xs font-medium text-zinc-500 uppercase tracking-wider">Explanation</span>
                <p className="text-sm text-zinc-400 mt-1 leading-relaxed">{action.explanation}</p>
              </div>

              {/* Matched Policies */}
              <div>
                <span className="text-xs font-medium text-zinc-500 uppercase tracking-wider">Matched Policies</span>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {action.matchedPolicies.map((policy) => (
                    <span
                      key={policy}
                      className="inline-flex items-center px-2 py-0.5 rounded text-xs font-mono text-zinc-400 bg-zinc-800/60 border border-zinc-700/40"
                    >
                      {policy}
                    </span>
                  ))}
                </div>
              </div>

              {/* Potential Impact */}
              <div>
                <span className="text-xs font-medium text-zinc-500 uppercase tracking-wider">Potential Impact</span>
                <p className="text-sm text-zinc-400 mt-1">{action.potentialImpact}</p>
              </div>

              {/* Suggested Decision */}
              <div>
                <span className="text-xs font-medium text-zinc-500 uppercase tracking-wider">Suggested Decision</span>
                <p className="text-sm text-zinc-400 mt-1 italic">{action.suggestedDecision}</p>
              </div>
            </div>

            {/* Card footer */}
            <div className="px-5 py-3 border-t border-zinc-800/50 bg-zinc-900/30">
              {action.status === 'pending_approval' ? (
                <div className="flex items-center justify-end gap-3">
                  <button
                    onClick={() => handleDecision(action.id, 'rejected')}
                    className="px-4 py-2 rounded-md text-sm font-medium bg-red-500/10 text-red-400 border border-red-500/25 hover:bg-red-500/20 transition-colors"
                  >
                    Reject
                  </button>
                  <button
                    onClick={() => handleDecision(action.id, 'approved')}
                    className="px-4 py-2 rounded-md text-sm font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/25 hover:bg-emerald-500/20 transition-colors"
                  >
                    Approve
                  </button>
                </div>
              ) : (
                <div className="flex items-center justify-end">
                  <StatusBadge status={action.status} />
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
