'use client';

import { useEffect, useState } from 'react';
import { api, Approval } from '@/lib/api';
import { formatTimestamp } from '@/lib/utils';
import { RiskBadge } from '@/components/ui/RiskBadge';
import { StatusBadge } from '@/components/ui/StatusBadge';

type Filter = 'all' | 'pending' | 'approved' | 'rejected';

export default function ApprovalsPage() {
  const [approvals, setApprovals] = useState<Approval[]>([]);
  const [filter, setFilter] = useState<Filter>('pending');
  const [error, setError] = useState<string | null>(null);

  async function refresh() {
    setApprovals(await api.approvals());
  }

  useEffect(() => {
    let cancelled = false;
    api.approvals()
      .then((nextApprovals) => {
        if (!cancelled) setApprovals(nextApprovals);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function decide(id: string, decision: 'approve' | 'reject') {
    setError(null);
    try {
      if (decision === 'approve') await api.approve(id);
      else await api.reject(id);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update approval');
    }
  }

  async function execute(id: string) {
    setError(null);
    try {
      await api.executeApproval(id);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to execute approved action');
    }
  }

  const filtered = filter === 'all' ? approvals : approvals.filter((approval) => approval.status === filter);

  return (
    <div className="veil-page space-y-10">
      <header className="flex flex-col gap-6 border-b pb-8 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="veil-label mb-4 text-[var(--accent)]">Human Gate</p>
          <h1 className="veil-heading-lg text-[var(--foreground)]">Approvals</h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[var(--muted-foreground)]">Authorize, reject, and audit risky agent actions before execution.</p>
        </div>
        <div className="flex w-fit border p-1">
          {(['pending', 'all', 'approved', 'rejected'] as Filter[]).map((item) => (
            <button
              key={item}
              onClick={() => setFilter(item)}
              className={`min-h-10 px-4 font-mono text-xs font-semibold uppercase transition-colors ${filter === item ? 'bg-[var(--foreground)] text-[var(--background)]' : 'text-[var(--muted-foreground)] hover:text-[var(--foreground)]'}`}
            >
              {item}
            </button>
          ))}
        </div>
      </header>

      {error && <div className="border border-[var(--danger)]/40 px-4 py-3 text-sm text-red-300">{error}</div>}

      <div className="space-y-4">
        {filtered.map((approval) => (
          <article key={approval.id} className="veil-panel">
            <div className="flex flex-col gap-4 border-b px-5 py-5 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-sm text-[var(--foreground)]">
                    {approval.tool_call?.tool_name}.{approval.tool_call?.action}
                  </span>
                  <RiskBadge level={approval.tool_call?.risk_level ?? 'medium'} />
                  <StatusBadge status={approval.status} />
                </div>
                <p className="mt-2 font-mono text-xs text-[var(--muted-foreground)]">{formatTimestamp(approval.created_at)} / {approval.requested_by}</p>
              </div>
              {approval.status === 'pending' && (
                <div className="flex gap-3">
                  <button
                    onClick={() => decide(approval.id, 'reject')}
                    className="min-h-11 border border-[var(--danger)] px-5 font-mono text-xs font-bold uppercase text-red-300 transition-colors hover:bg-[var(--danger)] hover:text-[var(--background)]"
                  >
                    Reject
                  </button>
                  <button
                    onClick={() => decide(approval.id, 'approve')}
                    className="min-h-11 border border-[var(--foreground)] px-5 font-mono text-xs font-bold uppercase text-[var(--foreground)] transition-colors hover:bg-[var(--foreground)] hover:text-[var(--background)]"
                  >
                    Approve
                  </button>
                </div>
              )}
              {approval.status === 'approved' && approval.tool_call?.execution_status === 'ready' && (
                <button
                  onClick={() => execute(approval.id)}
                  className="min-h-11 border border-[var(--foreground)] px-5 font-mono text-xs font-bold uppercase text-[var(--foreground)] transition-colors hover:bg-[var(--foreground)] hover:text-[var(--background)]"
                >
                  Mock Execute
                </button>
              )}
            </div>
            <div className="grid gap-5 px-5 py-5 lg:grid-cols-5">
              {[
                ['Tool', approval.tool_call?.tool_name],
                ['Action', approval.tool_call?.action],
                ['Resource', approval.tool_call?.resource],
                ['Destination', approval.tool_call?.destination],
                ['Approval ID', approval.id],
              ].map(([label, value]) => (
                <div key={label}>
                  <p className="veil-label">{label}</p>
                  <p className="mt-2 font-mono text-sm text-[var(--foreground)]">{value}</p>
                </div>
              ))}
            </div>
            <div className="border-t px-5 py-5">
              <p className="veil-label">Execution State</p>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <StatusBadge status={approval.tool_call?.execution_status ?? 'not_applicable'} />
                <span className="font-mono text-xs text-[var(--muted-foreground)]">Mock execution only. No external tool action is performed by this MVP.</span>
              </div>
            </div>
            <div className="border-t px-5 py-5">
              <p className="veil-label">Reason</p>
              <p className="mt-2 text-sm leading-relaxed text-[var(--muted-foreground)]">{approval.reason}</p>
            </div>
            <div className="border-t px-5 py-5">
              <p className="veil-label">Redacted Payload</p>
              <pre className="mt-3 max-h-72 overflow-auto border bg-[var(--background)] p-4 font-mono text-[11px] leading-relaxed text-[var(--muted-foreground)]">
                {JSON.stringify(approval.tool_call?.redacted_input_json ?? {}, null, 2)}
              </pre>
            </div>
          </article>
        ))}
        {filtered.length === 0 && (
          <div className="veil-panel px-5 py-12 text-center text-sm text-[var(--muted-foreground)]">
            No approvals match this filter.
          </div>
        )}
      </div>
    </div>
  );
}
