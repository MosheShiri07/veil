'use client';

import { FormEvent, useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { api, Policy } from '@/lib/api';
import { RiskBadge } from '@/components/ui/RiskBadge';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { defaultPolicyForm, PolicyForm } from '@/components/security/PolicyForm';

export default function PoliciesPage() {
  const [policies, setPolicies] = useState<Policy[]>([]);
  const [form, setForm] = useState(defaultPolicyForm);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function refresh() {
    setPolicies(await api.policies());
  }

  useEffect(() => {
    let cancelled = false;
    api.policies()
      .then((nextPolicies) => {
        if (!cancelled) setPolicies(nextPolicies);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function createPolicy(event: FormEvent) {
    event.preventDefault();
    setError(null);
    try {
      await api.createPolicy(form);
      setForm(defaultPolicyForm);
      setShowForm(false);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create policy');
    }
  }

  async function deletePolicy(id: string) {
    setError(null);
    try {
      await api.deletePolicy(id);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete policy');
    }
  }

  return (
    <div className="veil-page space-y-10">
      <header className="flex flex-col gap-6 border-b pb-8 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="veil-label mb-4 text-[var(--accent)]">Ruleset</p>
          <h1 className="veil-heading-lg text-[var(--foreground)]">Policies</h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[var(--muted-foreground)]">Deterministic matching across agent type, tool, action, resource, destination, and data sensitivity.</p>
        </div>
        <button
          onClick={() => setShowForm((value) => !value)}
          className="group inline-flex min-h-11 items-center gap-3 py-2 font-mono text-xs font-bold uppercase text-[var(--accent)] underline decoration-[var(--accent)] decoration-2 underline-offset-8"
        >
          <Plus className="h-4 w-4 transition-transform group-hover:rotate-90" strokeWidth={1.5} />
          New Policy
        </button>
      </header>

      {error && <div className="border border-[var(--danger)]/40 px-4 py-3 text-sm text-red-300">{error}</div>}
      {showForm && <PolicyForm form={form} onChange={setForm} onSubmit={createPolicy} />}

      <section className="veil-panel overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left">
                <th className="veil-label px-5 py-3 font-medium">Name</th>
                <th className="veil-label px-5 py-3 font-medium">Agent</th>
                <th className="veil-label px-5 py-3 font-medium">Match</th>
                <th className="veil-label px-5 py-3 font-medium">Destination</th>
                <th className="veil-label px-5 py-3 font-medium">Sensitivity</th>
                <th className="veil-label px-5 py-3 font-medium">Effect</th>
                <th className="veil-label px-5 py-3 font-medium">Risk</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y">
              {policies.map((policy) => (
                <tr key={policy.id} className="hover:bg-[var(--muted)]">
                  <td className="min-w-56 px-5 py-4 text-[var(--foreground)]">{policy.name}</td>
                  <td className="px-5 py-4 font-mono text-xs text-[var(--muted-foreground)]">{policy.agent_type}</td>
                  <td className="min-w-72 px-5 py-4 font-mono text-xs text-[var(--muted-foreground)]">
                    {policy.tool_name} / {policy.action} / {policy.resource}
                  </td>
                  <td className="px-5 py-4 font-mono text-xs text-[var(--muted-foreground)]">{policy.destination}</td>
                  <td className="px-5 py-4 font-mono text-xs text-[var(--muted-foreground)]">{policy.sensitivity}</td>
                  <td className="px-5 py-4"><StatusBadge status={policy.effect} /></td>
                  <td className="px-5 py-4"><RiskBadge level={policy.risk_level} /></td>
                  <td className="px-5 py-4 text-right">
                    <button onClick={() => deletePolicy(policy.id)} className="inline-flex h-9 w-9 items-center justify-center border text-[var(--muted-foreground)] hover:border-[var(--danger)] hover:text-red-300" aria-label="Delete policy">
                      <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
