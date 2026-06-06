'use client';

import { FormEvent, useEffect, useState } from 'react';
import { Bot, Plus } from 'lucide-react';
import { api, Agent } from '@/lib/api';
import { formatTimestamp } from '@/lib/utils';
import { StatusBadge } from '@/components/ui/StatusBadge';

export default function AgentsPage() {
  const [agents, setAgents] = useState<Agent[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: '', type: 'custom', description: '', status: 'active' });
  const [error, setError] = useState<string | null>(null);

  async function refresh() {
    setAgents(await api.agents());
  }

  useEffect(() => {
    let cancelled = false;
    api.agents()
      .then((nextAgents) => {
        if (!cancelled) setAgents(nextAgents);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function createAgent(event: FormEvent) {
    event.preventDefault();
    setError(null);
    try {
      await api.createAgent(form);
      setForm({ name: '', type: 'custom', description: '', status: 'active' });
      setShowForm(false);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create agent');
    }
  }

  return (
    <div className="veil-page space-y-10">
      <header className="flex flex-col gap-6 border-b pb-8 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="veil-label mb-4 text-[var(--accent)]">Identity Registry</p>
          <h1 className="veil-heading-lg text-[var(--foreground)]">Agents</h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[var(--muted-foreground)]">Runtime identities protected by Veil before they execute tools.</p>
        </div>
        <button onClick={() => setShowForm((value) => !value)} className="group inline-flex min-h-11 items-center gap-3 py-2 font-mono text-xs font-bold uppercase text-[var(--accent)] underline decoration-[var(--accent)] decoration-2 underline-offset-8">
          <Plus className="h-4 w-4 transition-transform group-hover:rotate-90" strokeWidth={1.5} />
          Add Agent
        </button>
      </header>

      {error && <div className="border border-[var(--danger)]/40 px-4 py-3 text-sm text-red-300">{error}</div>}

      {showForm && (
        <form onSubmit={createAgent} className="veil-panel p-5">
          <div className="grid gap-4 lg:grid-cols-[1fr_180px_2fr_180px]">
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required placeholder="Agent name" className="veil-input" />
            <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className="veil-input">
              <option value="customer_support">customer_support</option>
              <option value="developer">developer</option>
              <option value="finance">finance</option>
              <option value="soc">soc</option>
              <option value="it">it</option>
              <option value="custom">custom</option>
            </select>
            <input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Description" className="veil-input" />
            <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="veil-input">
              <option value="active">active</option>
              <option value="idle">idle</option>
              <option value="suspended">suspended</option>
              <option value="error">error</option>
            </select>
          </div>
          <div className="mt-5 flex justify-end">
            <button className="min-h-11 border border-[var(--foreground)] px-5 font-mono text-xs font-bold uppercase text-[var(--foreground)] transition-colors hover:bg-[var(--foreground)] hover:text-[var(--background)]">Create agent</button>
          </div>
        </form>
      )}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {agents.map((agent) => (
          <article key={agent.id} className="veil-panel p-5 transition-colors hover:border-[var(--accent)]">
            <div className="mb-5 flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center border bg-[var(--background)]">
                  <Bot className="h-5 w-5 text-[var(--accent)]" strokeWidth={1.5} />
                </div>
                <div>
                  <h2 className="text-lg font-black leading-none text-[var(--foreground)]">{agent.name}</h2>
                  <p className="mt-2 font-mono text-xs text-[var(--muted-foreground)]">{agent.type} / {agent.id}</p>
                </div>
              </div>
              <StatusBadge status={agent.status} />
            </div>
            <p className="min-h-12 text-sm leading-relaxed text-[var(--muted-foreground)]">{agent.description || 'No description provided.'}</p>
            <p className="mt-5 font-mono text-xs text-[var(--muted-foreground)]">Created {formatTimestamp(agent.created_at)}</p>
          </article>
        ))}
      </div>
    </div>
  );
}
