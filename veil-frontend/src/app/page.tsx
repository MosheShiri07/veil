'use client';

import { useEffect, useState } from 'react';
import { Activity, AlertTriangle, Bot, EyeOff, Play, Radar, ShieldCheck, ShieldOff } from 'lucide-react';
import { api, Approval, DashboardStats, GuardResponse, ToolCall } from '@/lib/api';
import { MetricCard } from '@/components/ui/MetricCard';
import { RiskBadge } from '@/components/ui/RiskBadge';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { ToolCallTimeline } from '@/components/security/ToolCallTimeline';

const emptyStats: DashboardStats = {
  protected_agents: 0,
  total_interceptions: 0,
  allowed_actions: 0,
  redacted_actions: 0,
  blocked_actions: 0,
  pending_approvals: 0,
  critical_events: 0,
  high_risk_agents: 0,
  prompt_injection_detections: 0,
};

export default function OverviewPage() {
  const [stats, setStats] = useState<DashboardStats>(emptyStats);
  const [activity, setActivity] = useState<ToolCall[]>([]);
  const [approvals, setApprovals] = useState<Approval[]>([]);
  const [demoResults, setDemoResults] = useState<GuardResponse[]>([]);
  const [loadingDemo, setLoadingDemo] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function refresh() {
    const [nextStats, nextActivity, nextApprovals] = await Promise.all([
      api.dashboard(),
      api.activity(),
      api.approvals(),
    ]);
    setStats(nextStats);
    setActivity(nextActivity.slice(0, 6));
    setApprovals(nextApprovals);
  }

  useEffect(() => {
    let cancelled = false;
    Promise.all([api.dashboard(), api.activity(), api.approvals()])
      .then(([nextStats, nextActivity, nextApprovals]) => {
        if (cancelled) return;
        setStats(nextStats);
        setActivity(nextActivity.slice(0, 6));
        setApprovals(nextApprovals);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function runDemo() {
    setLoadingDemo(true);
    setError(null);
    try {
      const response = await api.runDemo();
      setDemoResults(response.results);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo failed');
    } finally {
      setLoadingDemo(false);
    }
  }

  return (
    <div className="veil-page space-y-12">
      <div className="grid gap-8 border-b pb-10 lg:grid-cols-[1fr_300px] lg:items-end">
        <div>
          <p className="veil-label mb-4 text-[var(--accent)]">AI Agent Runtime Gateway</p>
          <h1 className="veil-heading-xl max-w-5xl text-[var(--foreground)]">Intercept. Inspect. Decide.</h1>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-[var(--muted-foreground)]">
            Veil sits between AI agents and external tools, detecting prompt injection, redacting sensitive data, enforcing policy, and creating approvals before actions execute.
          </p>
        </div>
        <button
          onClick={runDemo}
          disabled={loadingDemo}
          className="group inline-flex w-fit items-center gap-3 py-3 font-mono text-xs font-bold uppercase text-[var(--accent)] underline decoration-[var(--accent)] decoration-2 underline-offset-8 transition-transform active:translate-y-px disabled:pointer-events-none disabled:opacity-50"
        >
          <Play className="h-4 w-4 transition-transform group-hover:translate-x-1" strokeWidth={1.5} />
          {loadingDemo ? 'Running runtime demo...' : 'Run runtime demo'}
        </button>
      </div>

      {error && <div className="border border-[var(--danger)]/40 bg-transparent px-4 py-3 text-sm text-red-300">{error}</div>}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Interceptions" value={stats.total_interceptions} icon={Activity} accent="cyan" />
        <MetricCard label="Protected Agents" value={stats.protected_agents} icon={Bot} accent="cyan" />
        <MetricCard label="Blocked Threats" value={stats.blocked_actions} icon={ShieldOff} accent="red" />
        <MetricCard label="Pending Approvals" value={stats.pending_approvals} icon={ShieldCheck} accent="amber" />
        <MetricCard label="Redacted Actions" value={stats.redacted_actions} icon={EyeOff} accent="amber" />
        <MetricCard label="Critical Events" value={stats.critical_events} icon={AlertTriangle} accent="red" />
        <MetricCard label="High-Risk Agents" value={stats.high_risk_agents} icon={Radar} accent="red" />
        <MetricCard label="Injection Detections" value={stats.prompt_injection_detections} icon={AlertTriangle} accent="red" />
      </div>

      {demoResults.length > 0 && (
        <section className="veil-panel">
          <div className="border-b px-5 py-4">
            <p className="veil-label text-[var(--accent)]">Demo: Multi-Agent Runtime Security</p>
          </div>
          <div className="grid gap-3 p-4 md:grid-cols-5">
            {demoResults.map((result) => (
              <div key={result.tool_call_id} className="border bg-[var(--background)] p-3">
                <div className="mb-3 flex flex-wrap items-center gap-2">
                  <StatusBadge status={result.decision} />
                  <RiskBadge level={result.risk} />
                </div>
                <p className="text-xs leading-relaxed text-[var(--muted-foreground)]">{result.reason}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <section className="veil-panel xl:col-span-2">
          <div className="border-b px-5 py-4">
            <p className="veil-label">Recent Runtime Activity</p>
          </div>
          <ToolCallTimeline calls={activity} />
        </section>

        <section className="veil-panel">
          <div className="border-b px-5 py-4">
            <p className="veil-label">Pending Approvals</p>
          </div>
          <div className="divide-y">
            {approvals.filter((approval) => approval.status === 'pending').slice(0, 6).map((approval) => (
              <div key={approval.id} className="px-5 py-4">
                <div className="mb-2 flex items-center justify-between gap-3">
                  <span className="font-mono text-xs text-[var(--foreground)]">{approval.tool_call?.tool_name}.{approval.tool_call?.action}</span>
                  <RiskBadge level={approval.tool_call?.risk_level ?? 'medium'} />
                </div>
                <p className="text-xs leading-relaxed text-[var(--muted-foreground)]">{approval.reason}</p>
              </div>
            ))}
            {approvals.filter((approval) => approval.status === 'pending').length === 0 && (
              <div className="px-5 py-8 text-sm text-[var(--muted-foreground)]">No pending approvals.</div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
