'use client';
import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';
import { Search, Bell, ChevronDown } from 'lucide-react';
import { api } from '@/lib/api';

const environments = ['Production', 'Staging', 'Development'];

export function Topbar() {
  const [envOpen, setEnvOpen] = useState(false);
  const [selectedEnv, setSelectedEnv] = useState('Production');
  const [agentCount, setAgentCount] = useState(0);
  const [policyCount, setPolicyCount] = useState(0);

  useEffect(() => {
    let cancelled = false;
    Promise.all([api.dashboard(), api.policies()])
      .then(([stats, policies]) => {
        if (cancelled) return;
        setAgentCount(stats.protected_agents);
        setPolicyCount(policies.length);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <header className="flex h-16 flex-shrink-0 items-center justify-between border-b bg-[var(--background)] px-8">
      {/* Left: Live status */}
      <div className="flex items-center gap-3 text-sm">
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--success)] opacity-75" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-[var(--success)]" />
        </span>
        <span className="veil-label normal-case tracking-normal text-[var(--muted-foreground)]">
          Enforcing <span className="font-bold text-[var(--foreground)]">{policyCount}</span> policies / <span className="font-bold text-[var(--foreground)]">{agentCount}</span> agents
        </span>
      </div>

      {/* Center: Search */}
      <div className="mx-8 max-w-md flex-1">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted-foreground)]" strokeWidth={1.5} />
          <input
            type="text"
            placeholder="Search agents, policies, events..."
            className="veil-input h-10 min-h-10 w-full pl-10 pr-4 text-sm"
          />
        </div>
      </div>

      {/* Right: Env selector, Bell, Avatar */}
      <div className="flex items-center gap-4">
        {/* Environment Selector */}
        <div className="relative">
          <button
            onClick={() => setEnvOpen(!envOpen)}
            className="flex min-h-10 items-center gap-2 border px-3 py-1.5 text-xs font-semibold uppercase text-[var(--muted-foreground)] transition-colors hover:border-[var(--accent)] hover:text-[var(--foreground)]"
          >
            <span className={cn(
              'w-1.5 h-1.5 rounded-full',
              selectedEnv === 'Production' ? 'bg-emerald-400' : selectedEnv === 'Staging' ? 'bg-amber-400' : 'bg-zinc-500'
            )} />
            {selectedEnv}
            <ChevronDown className="h-3 w-3" strokeWidth={1.5} />
          </button>
          {envOpen && (
            <div className="absolute right-0 top-full z-50 mt-1 w-40 border bg-[var(--card)] py-1">
              {environments.map((env) => (
                <button
                  key={env}
                  onClick={() => { setSelectedEnv(env); setEnvOpen(false); }}
                  className={cn(
                    'flex w-full items-center gap-2 px-3 py-2 text-left text-xs uppercase transition-colors',
                    selectedEnv === env ? 'bg-[var(--muted)] text-[var(--foreground)]' : 'text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
                  )}
                >
                  <span className={cn(
                    'w-1.5 h-1.5 rounded-full',
                    env === 'Production' ? 'bg-emerald-400' : env === 'Staging' ? 'bg-amber-400' : 'bg-zinc-500'
                  )} />
                  {env}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Notifications */}
        <button className="relative min-h-10 min-w-10 border border-transparent p-2 text-[var(--muted-foreground)] transition-colors hover:border-[var(--border)] hover:text-[var(--foreground)]">
          <Bell className="h-4 w-4" strokeWidth={1.5} />
          <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
        </button>

        {/* User Avatar */}
        <div className="flex h-9 w-9 items-center justify-center border bg-[var(--muted)]">
          <span className="font-mono text-xs font-semibold text-[var(--foreground)]">MS</span>
        </div>
      </div>
    </header>
  );
}
