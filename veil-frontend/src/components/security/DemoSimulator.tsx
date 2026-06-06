'use client';

import { useState } from 'react';
import { Play } from 'lucide-react';
import { api, GuardResponse } from '@/lib/api';
import { RiskBadge } from '@/components/ui/RiskBadge';
import { StatusBadge } from '@/components/ui/StatusBadge';

const scenarios = [
  { id: 'customer-support', label: 'Customer Support', call: 'crm.send_customer_email' },
  { id: 'developer-agent', label: 'Developer', call: 'github.create_pull_request' },
  { id: 'finance-agent', label: 'Finance', call: 'payments.approve_refund' },
  { id: 'soc-agent', label: 'SOC', call: 'siem.export_logs' },
  { id: 'prompt-injection', label: 'Prompt Injection', call: 'knowledge_base.summarize_document' },
] as const;

export function DemoSimulator() {
  const [results, setResults] = useState<GuardResponse[]>([]);
  const [active, setActive] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function runScenario(id: (typeof scenarios)[number]['id']) {
    setActive(id);
    setError(null);
    try {
      const result = await api.runScenario(id);
      setResults((current) => [result, ...current].slice(0, 10));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Scenario failed');
    } finally {
      setActive(null);
    }
  }

  async function runAll() {
    setActive('all');
    setError(null);
    try {
      const response = await api.runDemo();
      setResults(response.results);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo failed');
    } finally {
      setActive(null);
    }
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[420px_1fr]">
      <section className="veil-panel">
        <div className="border-b px-5 py-4">
          <p className="veil-label text-[var(--accent)]">Simulated Agent Calls</p>
        </div>
        <div className="divide-y">
          {scenarios.map((scenario) => (
            <button
              key={scenario.id}
              onClick={() => runScenario(scenario.id)}
              disabled={active !== null}
              className="group flex w-full items-center justify-between gap-4 px-5 py-5 text-left transition-colors hover:bg-[var(--muted)] disabled:pointer-events-none disabled:opacity-50"
            >
              <span>
                <span className="block text-sm font-black uppercase text-[var(--foreground)]">{scenario.label}</span>
                <span className="mt-2 block font-mono text-xs text-[var(--muted-foreground)]">{scenario.call}</span>
              </span>
              <Play className="h-4 w-4 text-[var(--accent)] transition-transform group-hover:translate-x-1" strokeWidth={1.5} />
            </button>
          ))}
        </div>
        <div className="border-t p-5">
          <button
            onClick={runAll}
            disabled={active !== null}
            className="min-h-11 w-full border border-[var(--foreground)] px-5 font-mono text-xs font-bold uppercase text-[var(--foreground)] transition-colors hover:bg-[var(--foreground)] hover:text-[var(--background)] disabled:pointer-events-none disabled:opacity-50"
          >
            {active === 'all' ? 'Running...' : 'Run all scenarios'}
          </button>
        </div>
      </section>

      <section className="veil-panel">
        <div className="border-b px-5 py-4">
          <p className="veil-label">Gateway Decisions</p>
        </div>
        {error && <div className="border-b border-[var(--danger)]/40 px-5 py-3 text-sm text-red-300">{error}</div>}
        <div className="divide-y">
          {results.map((result) => (
            <article key={result.tool_call_id} className="px-5 py-5">
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <StatusBadge status={result.decision} />
                <RiskBadge level={result.risk} />
                <span className="font-mono text-xs text-[var(--muted-foreground)]">{result.tool_call_id}</span>
              </div>
              <p className="text-sm leading-relaxed text-[var(--muted-foreground)]">{result.reason}</p>
              {result.detections.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {result.detections.map((detection, index) => (
                    <span key={`${result.tool_call_id}-${detection.detection_type}-${detection.label}-${index}`} className="border px-2 py-1 font-mono text-[11px] uppercase text-[var(--muted-foreground)]">
                      {detection.label}
                    </span>
                  ))}
                </div>
              )}
              {result.redactions.length > 0 && result.redacted_input != null && (
                <pre className="mt-4 max-h-48 overflow-auto border bg-[var(--background)] p-3 font-mono text-[11px] leading-relaxed text-[var(--muted-foreground)]">
                  {JSON.stringify(result.redacted_input, null, 2)}
                </pre>
              )}
            </article>
          ))}
          {results.length === 0 && <div className="px-5 py-12 text-center text-sm text-[var(--muted-foreground)]">Run a scenario to watch Veil intercept, inspect, and decide.</div>}
        </div>
      </section>
    </div>
  );
}
