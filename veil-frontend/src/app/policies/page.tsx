'use client';

import { useState } from 'react';
import { Plus, FileText, Zap, Clock } from 'lucide-react';
import { mockPolicies } from '@/lib/mock-data';
import { Policy, PolicyAction, RiskLevel } from '@/lib/types';
import { cn, formatRelativeTime } from '@/lib/utils';
import { RiskBadge } from '@/components/ui/RiskBadge';

const actionColors: Record<PolicyAction, { bg: string; text: string; border: string }> = {
  BLOCK: { bg: 'bg-red-500/10', text: 'text-red-400', border: 'border-red-500/20' },
  REQUIRE_APPROVAL: { bg: 'bg-amber-500/10', text: 'text-amber-400', border: 'border-amber-500/20' },
  MASK: { bg: 'bg-cyan-500/10', text: 'text-cyan-400', border: 'border-cyan-500/20' },
  LOG_ONLY: { bg: 'bg-zinc-500/10', text: 'text-zinc-400', border: 'border-zinc-500/20' },
  ALLOW: { bg: 'bg-emerald-500/10', text: 'text-emerald-400', border: 'border-emerald-500/20' },
  SIMULATE: { bg: 'bg-violet-500/10', text: 'text-violet-400', border: 'border-violet-500/20' },
};

function ActionBadge({ action }: { action: PolicyAction }) {
  const config = actionColors[action];
  return (
    <span className={cn('inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border', config.bg, config.text, config.border)}>
      {action.replace('_', ' ')}
    </span>
  );
}

export default function PoliciesPage() {
  const [policies, setPolicies] = useState<Policy[]>(mockPolicies);
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    scope: '',
    severity: 'medium' as RiskLevel,
    condition: '',
    action: 'BLOCK' as PolicyAction,
  });

  function togglePolicy(id: string) {
    setPolicies((prev) =>
      prev.map((p) => (p.id === id ? { ...p, enabled: !p.enabled } : p))
    );
  }

  function handleCreate() {
    if (!formData.name.trim()) return;
    const newPolicy: Policy = {
      id: `pol-${Date.now()}`,
      name: formData.name,
      description: formData.description,
      scope: formData.scope,
      severity: formData.severity,
      condition: formData.condition,
      action: formData.action,
      enabled: true,
      lastTriggered: new Date().toISOString(),
      triggerCount: 0,
    };
    setPolicies((prev) => [newPolicy, ...prev]);
    setFormData({ name: '', description: '', scope: '', severity: 'medium', condition: '', action: 'BLOCK' });
    setShowModal(false);
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-zinc-100">Policy Engine</h1>
          <p className="text-sm text-zinc-500 mt-1">Define and manage security enforcement rules</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 text-sm font-medium hover:bg-cyan-500/20 transition-colors"
        >
          <Plus className="w-4 h-4" />
          Create Policy
        </button>
      </div>

      {/* Policy List */}
      <div className="space-y-3">
        {policies.map((policy) => (
          <div
            key={policy.id}
            className={cn(
              'bg-zinc-950 border rounded-lg p-5 transition-colors',
              policy.enabled ? 'border-zinc-800/50 hover:border-zinc-700/50' : 'border-zinc-800/30 opacity-60'
            )}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1 min-w-0 space-y-3">
                {/* Top row: name + badges */}
                <div className="flex items-center gap-3 flex-wrap">
                  <h3 className="text-sm font-semibold text-zinc-100">{policy.name}</h3>
                  <ActionBadge action={policy.action} />
                  <RiskBadge level={policy.severity} />
                </div>

                {/* Description */}
                <p className="text-sm text-zinc-400">{policy.description}</p>

                {/* Scope + Condition */}
                <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs">
                  <div>
                    <span className="text-zinc-500">Scope: </span>
                    <span className="text-zinc-300">{policy.scope}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-zinc-500">Condition:</span>
                    <code className="px-1.5 py-0.5 rounded bg-zinc-900 text-zinc-300 font-mono text-[11px]">
                      {policy.condition}
                    </code>
                  </div>
                </div>

                {/* Stats */}
                <div className="flex items-center gap-4 text-xs text-zinc-500">
                  <div className="flex items-center gap-1.5">
                    <Zap className="w-3 h-3" />
                    <span>{policy.triggerCount.toLocaleString()} triggers</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Clock className="w-3 h-3" />
                    <span>Last triggered {formatRelativeTime(policy.lastTriggered)}</span>
                  </div>
                </div>
              </div>

              {/* Toggle Switch */}
              <button
                onClick={() => togglePolicy(policy.id)}
                className={cn(
                  'relative w-10 h-5 rounded-full transition-colors flex-shrink-0 mt-1',
                  policy.enabled ? 'bg-cyan-500' : 'bg-zinc-700'
                )}
                aria-label={policy.enabled ? 'Disable policy' : 'Enable policy'}
              >
                <span
                  className={cn(
                    'absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white transition-transform',
                    policy.enabled && 'translate-x-5'
                  )}
                />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Create Policy Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setShowModal(false)}
          />

          {/* Modal */}
          <div className="relative w-full max-w-lg mx-4 bg-zinc-950 border border-zinc-800/50 rounded-xl p-6 space-y-5">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center">
                <FileText className="w-4 h-4 text-cyan-400" />
              </div>
              <h2 className="text-lg font-semibold text-zinc-100">Create Policy</h2>
            </div>

            <div className="space-y-4">
              {/* Policy Name */}
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1.5">Policy Name</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g., Block Unauthorized API Calls"
                  className="w-full px-3 py-2 rounded-lg bg-zinc-900 border border-zinc-800 text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-cyan-500/50"
                />
              </div>

              {/* Description */}
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1.5">Description</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Describe what this policy enforces..."
                  rows={2}
                  className="w-full px-3 py-2 rounded-lg bg-zinc-900 border border-zinc-800 text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-cyan-500/50 resize-none"
                />
              </div>

              {/* Scope */}
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1.5">Scope</label>
                <input
                  type="text"
                  value={formData.scope}
                  onChange={(e) => setFormData({ ...formData, scope: e.target.value })}
                  placeholder="e.g., All Production Agents"
                  className="w-full px-3 py-2 rounded-lg bg-zinc-900 border border-zinc-800 text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-cyan-500/50"
                />
              </div>

              {/* Severity + Action row */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1.5">Severity</label>
                  <select
                    value={formData.severity}
                    onChange={(e) => setFormData({ ...formData, severity: e.target.value as RiskLevel })}
                    className="w-full px-3 py-2 rounded-lg bg-zinc-900 border border-zinc-800 text-sm text-zinc-100 focus:outline-none focus:border-cyan-500/50"
                  >
                    <option value="critical">Critical</option>
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1.5">Action</label>
                  <select
                    value={formData.action}
                    onChange={(e) => setFormData({ ...formData, action: e.target.value as PolicyAction })}
                    className="w-full px-3 py-2 rounded-lg bg-zinc-900 border border-zinc-800 text-sm text-zinc-100 focus:outline-none focus:border-cyan-500/50"
                  >
                    <option value="BLOCK">BLOCK</option>
                    <option value="REQUIRE_APPROVAL">REQUIRE_APPROVAL</option>
                    <option value="MASK">MASK</option>
                    <option value="LOG_ONLY">LOG_ONLY</option>
                    <option value="ALLOW">ALLOW</option>
                    <option value="SIMULATE">SIMULATE</option>
                  </select>
                </div>
              </div>

              {/* Condition */}
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1.5">Condition</label>
                <textarea
                  value={formData.condition}
                  onChange={(e) => setFormData({ ...formData, condition: e.target.value })}
                  placeholder='e.g., action.type == "api_call" AND target NOT IN allowlist'
                  rows={2}
                  className="w-full px-3 py-2 rounded-lg bg-zinc-900 border border-zinc-800 text-sm text-zinc-100 placeholder-zinc-600 font-mono focus:outline-none focus:border-cyan-500/50 resize-none"
                />
              </div>
            </div>

            {/* Footer buttons */}
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setShowModal(false)}
                className="px-4 py-2 rounded-lg text-sm font-medium text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleCreate}
                className="px-4 py-2 rounded-lg bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 text-sm font-medium hover:bg-cyan-500/20 transition-colors"
              >
                Create Policy
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
