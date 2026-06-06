'use client';

import { useEffect, useState } from 'react';
import { api, ToolCall } from '@/lib/api';
import { formatTimestamp } from '@/lib/utils';
import { RiskBadge } from '@/components/ui/RiskBadge';
import { StatusBadge } from '@/components/ui/StatusBadge';

function labels(value: unknown): string {
  return Array.isArray(value) && value.length > 0 ? value.join(', ') : '-';
}

export default function ActivityPage() {
  const [activity, setActivity] = useState<ToolCall[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    api.activity()
      .then((items) => {
        if (!cancelled) setActivity(items);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="veil-page space-y-10">
      <header className="border-b pb-8">
        <p className="veil-label mb-4 text-[var(--accent)]">Decision Stream</p>
        <h1 className="veil-heading-lg text-[var(--foreground)]">Activity</h1>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-[var(--muted-foreground)]">Every guarded tool call, destination, detection, policy decision, and risk classification in the runtime path.</p>
      </header>

      {error && <div className="border border-[var(--danger)]/40 px-4 py-3 text-sm text-red-300">{error}</div>}

      <section className="veil-panel overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left">
                <th className="veil-label px-5 py-3 font-medium">Time</th>
                <th className="veil-label px-5 py-3 font-medium">Agent</th>
                <th className="veil-label px-5 py-3 font-medium">Tool Call</th>
                <th className="veil-label px-5 py-3 font-medium">Destination</th>
                <th className="veil-label px-5 py-3 font-medium">Detections</th>
                <th className="veil-label px-5 py-3 font-medium">Risk</th>
                <th className="veil-label px-5 py-3 font-medium">Decision</th>
                <th className="veil-label px-5 py-3 font-medium">Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {activity.map((item) => (
                <tr key={item.id} className="align-top hover:bg-[var(--muted)]">
                  <td className="whitespace-nowrap px-5 py-4 text-[var(--muted-foreground)]">{formatTimestamp(item.created_at)}</td>
                  <td className="px-5 py-4">
                    <p className="text-[var(--foreground)]">{item.agent_name ?? item.agent_id}</p>
                    <p className="mt-1 font-mono text-xs text-[var(--muted-foreground)]">{item.agent_type}</p>
                  </td>
                  <td className="px-5 py-4 font-mono text-xs text-[var(--foreground)]">
                    {item.tool_name}.{item.action}
                    <span className="block pt-1 text-[var(--muted-foreground)]">{item.resource}</span>
                  </td>
                  <td className="px-5 py-4 font-mono text-xs text-[var(--muted-foreground)]">{item.destination}</td>
                  <td className="min-w-44 px-5 py-4 font-mono text-[11px] uppercase text-[var(--muted-foreground)]">
                    <span className="block">{labels(item.detected_sensitive_types_json)}</span>
                    <span className="mt-1 block text-[var(--accent)]">{labels(item.detected_injection_patterns_json)}</span>
                  </td>
                  <td className="px-5 py-4"><RiskBadge level={item.risk_level} /></td>
                  <td className="px-5 py-4"><StatusBadge status={item.decision} /></td>
                  <td className="min-w-72 px-5 py-4 text-[var(--muted-foreground)]">{item.reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
