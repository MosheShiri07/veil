'use client';

import { FormEvent } from 'react';
import { PolicyEffect, PolicyInput, RiskLevel } from '@/lib/api';

const fieldClass = 'veil-input mt-2 w-full font-mono normal-case';

export const defaultPolicyForm: PolicyInput = {
  name: '',
  agent_type: '*',
  tool_name: '*',
  action: '*',
  resource: '*',
  destination: '*',
  sensitivity: '*',
  effect: 'require_approval',
  risk_level: 'medium',
  requires_approval: true,
};

export function PolicyForm({
  form,
  onChange,
  onSubmit,
}: {
  form: PolicyInput;
  onChange: (form: PolicyInput) => void;
  onSubmit: (event: FormEvent) => void;
}) {
  return (
    <form onSubmit={onSubmit} className="veil-panel p-5">
      <div className="grid gap-4 lg:grid-cols-4">
        <label className="veil-label lg:col-span-2">
          Name
          <input value={form.name} onChange={(e) => onChange({ ...form, name: e.target.value })} required className="veil-input mt-2 w-full normal-case" />
        </label>
        <label className="veil-label">
          Effect
          <select
            value={form.effect}
            onChange={(e) => {
              const effect = e.target.value as PolicyEffect;
              onChange({ ...form, effect, requires_approval: effect === 'require_approval' });
            }}
            className="veil-input mt-2 w-full normal-case"
          >
            <option value="allow">allow</option>
            <option value="redact_and_allow">redact_and_allow</option>
            <option value="require_approval">require_approval</option>
            <option value="block">block</option>
          </select>
        </label>
        <label className="veil-label">
          Risk
          <select value={form.risk_level} onChange={(e) => onChange({ ...form, risk_level: e.target.value as RiskLevel })} className="veil-input mt-2 w-full normal-case">
            <option value="low">low</option>
            <option value="medium">medium</option>
            <option value="high">high</option>
            <option value="critical">critical</option>
          </select>
        </label>
        {(['agent_type', 'tool_name', 'action', 'resource', 'destination', 'sensitivity'] as const).map((field) => (
          <label key={field} className="veil-label">
            {field.replace('_', ' ')}
            <input value={form[field]} onChange={(e) => onChange({ ...form, [field]: e.target.value })} required className={fieldClass} />
          </label>
        ))}
        <label className="flex items-end gap-3 pb-3 text-sm text-[var(--muted-foreground)]">
          <input type="checkbox" checked={form.requires_approval} onChange={(e) => onChange({ ...form, requires_approval: e.target.checked })} className="h-4 w-4 accent-[var(--accent)]" />
          Requires approval
        </label>
      </div>
      <div className="mt-6 flex justify-end">
        <button className="min-h-11 border border-[var(--foreground)] px-5 font-mono text-xs font-bold uppercase text-[var(--foreground)] transition-colors hover:bg-[var(--foreground)] hover:text-[var(--background)]">
          Create policy
        </button>
      </div>
    </form>
  );
}
