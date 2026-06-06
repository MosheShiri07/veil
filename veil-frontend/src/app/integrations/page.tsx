'use client';

import { useEffect, useState } from 'react';
import { CreditCard, Database, GitBranch, Mail, MessageSquare, Plug, Shield, Users } from 'lucide-react';
import { api, Integration } from '@/lib/api';
import { StatusBadge } from '@/components/ui/StatusBadge';

const icons = {
  crm: Users,
  code_repository: GitBranch,
  payment_provider: CreditCard,
  security_logs: Database,
  collaboration: MessageSquare,
  identity: Shield,
  productivity: Mail,
};

export default function IntegrationsPage() {
  const [integrations, setIntegrations] = useState<Integration[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    api.integrations()
      .then((items) => {
        if (!cancelled) setIntegrations(items);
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
        <p className="veil-label mb-4 text-[var(--accent)]">Adapter Surface</p>
        <h1 className="veil-heading-lg text-[var(--foreground)]">Integrations</h1>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-[var(--muted-foreground)]">Mocked and planned tool adapters that route AI-agent actions through Veil before execution.</p>
      </header>

      {error && <div className="border border-[var(--danger)]/40 px-4 py-3 text-sm text-red-300">{error}</div>}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {integrations.map((integration, index) => {
          const Icon = icons[integration.type as keyof typeof icons] ?? Plug;
          return (
            <article key={integration.id} className="veil-panel relative p-5 transition-colors hover:border-[var(--accent)]">
              <span className="absolute right-5 top-5 font-mono text-5xl font-black leading-none text-[var(--border)]">{String(index + 1).padStart(2, '0')}</span>
              <div className="relative mb-8 flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center border bg-[var(--background)]">
                    <Icon className="h-5 w-5 text-[var(--foreground)]" strokeWidth={1.5} />
                  </div>
                  <div>
                    <h2 className="text-lg font-black text-[var(--foreground)]">{integration.name}</h2>
                    <p className="mt-1 font-mono text-xs text-[var(--muted-foreground)]">{integration.type}</p>
                  </div>
                </div>
                <StatusBadge status={integration.status} />
              </div>
              <p className="relative text-sm leading-relaxed text-[var(--muted-foreground)]">
                {integration.status === 'mocked'
                  ? 'Available for deterministic local demo scenarios. No external OAuth or live execution is enabled.'
                  : 'Planned adapter. Runtime gateway contracts are ready; external authorization is intentionally out of scope for this MVP.'}
              </p>
            </article>
          );
        })}
      </div>
    </div>
  );
}
