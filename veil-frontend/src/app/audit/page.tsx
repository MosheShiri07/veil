'use client';

import { useEffect, useState } from 'react';
import { api, AuditEvent } from '@/lib/api';
import { formatTimestamp } from '@/lib/utils';
import { StatusBadge } from '@/components/ui/StatusBadge';

export default function AuditPage() {
  const [events, setEvents] = useState<AuditEvent[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    api.audit()
      .then((items) => {
        if (!cancelled) setEvents(items);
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
        <p className="veil-label mb-4 text-[var(--accent)]">Evidence Trail</p>
        <h1 className="veil-heading-lg text-[var(--foreground)]">Audit Log</h1>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-[var(--muted-foreground)]">Immutable-style event trail for security decisions and approval actions.</p>
      </header>

      {error && <div className="border border-[var(--danger)]/40 px-4 py-3 text-sm text-red-300">{error}</div>}

      <section className="veil-panel">
        <div className="divide-y">
          {events.map((event) => (
            <div key={event.id} className="grid gap-4 px-5 py-5 lg:grid-cols-[190px_180px_1fr]">
              <div className="font-mono text-xs text-[var(--muted-foreground)]">{formatTimestamp(event.created_at)}</div>
              <div className="space-y-3">
                <StatusBadge status={event.severity} />
                <p className="font-mono text-[11px] text-[var(--muted-foreground)]">{event.event_type}</p>
              </div>
              <div>
                <p className="text-sm text-[var(--foreground)]">{event.message}</p>
                <pre className="mt-3 max-h-28 overflow-auto border bg-[var(--background)] p-3 text-xs text-[var(--muted-foreground)]">
                  {JSON.stringify(event.metadata_json, null, 2)}
                </pre>
              </div>
            </div>
          ))}
          {events.length === 0 && <div className="px-5 py-12 text-center text-sm text-[var(--muted-foreground)]">No audit events recorded.</div>}
        </div>
      </section>
    </div>
  );
}
