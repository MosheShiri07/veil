'use client';

import { ToolCall } from '@/lib/api';
import { formatTimestamp } from '@/lib/utils';
import { RiskBadge } from '@/components/ui/RiskBadge';
import { StatusBadge } from '@/components/ui/StatusBadge';

export function ToolCallTimeline({ calls }: { calls: ToolCall[] }) {
  return (
    <div className="divide-y">
      {calls.map((call) => (
        <article key={call.id} className="grid gap-4 px-5 py-5 lg:grid-cols-[180px_1fr_160px]">
          <div>
            <p className="font-mono text-xs text-[var(--muted-foreground)]">{formatTimestamp(call.created_at)}</p>
            <p className="mt-2 font-mono text-xs text-[var(--muted-foreground)]">{call.agent_type}</p>
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-sm text-[var(--foreground)]">{call.tool_name}.{call.action}</span>
              <span className="font-mono text-xs text-[var(--muted-foreground)]">/ {call.resource} / {call.destination}</span>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-[var(--muted-foreground)]">{call.reason}</p>
          </div>
          <div className="flex items-start gap-2 lg:justify-end">
            <RiskBadge level={call.risk_level} />
            <StatusBadge status={call.decision} />
          </div>
        </article>
      ))}
      {calls.length === 0 && <div className="px-5 py-12 text-center text-sm text-[var(--muted-foreground)]">No guarded calls yet.</div>}
    </div>
  );
}
