'use client';

import { useState } from 'react';
import {
  Building2,
  ShieldCheck,
  UserCheck,
  Fingerprint,
  ScrollText,
  Bell,
  Check,
  ExternalLink,
} from 'lucide-react';

function Toggle({
  enabled,
  onChange,
}: {
  enabled: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!enabled)}
      className={`relative inline-flex h-5 w-10 shrink-0 rounded-full transition-colors duration-200 ${
        enabled ? 'bg-emerald-500' : 'bg-zinc-700'
      }`}
    >
      <span
        className={`pointer-events-none inline-block h-4 w-4 rounded-full bg-white shadow transform transition-transform duration-200 mt-0.5 ${
          enabled ? 'translate-x-5 ml-0.5' : 'translate-x-0.5'
        }`}
      />
    </button>
  );
}

function SectionCard({
  icon: Icon,
  title,
  children,
}: {
  icon: typeof Building2;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-lg border border-zinc-800/50 bg-zinc-950 p-6">
      <div className="flex items-center gap-2 mb-5">
        <Icon className="h-4 w-4 text-zinc-400" />
        <h2 className="text-sm font-semibold text-zinc-100">{title}</h2>
      </div>
      <div className="space-y-5">{children}</div>
    </div>
  );
}

function FieldRow({
  label,
  description,
  children,
}: {
  label: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-8">
      <div className="min-w-0">
        <p className="text-sm text-zinc-200">{label}</p>
        {description && (
          <p className="text-xs text-zinc-500 mt-0.5">{description}</p>
        )}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

export default function SettingsPage() {
  // Organization Profile
  const [orgName, setOrgName] = useState('Acme Corp');
  const [environment, setEnvironment] = useState<string>('production');

  // Security Defaults
  const [policyMode, setPolicyMode] = useState('enforce');
  const [riskThreshold, setRiskThreshold] = useState(70);
  const [autoBlockThreshold, setAutoBlockThreshold] = useState(90);

  // Approval Rules
  const [approveHighRisk, setApproveHighRisk] = useState(true);
  const [approveProduction, setApproveProduction] = useState(true);
  const [approvalTimeout, setApprovalTimeout] = useState(24);

  // Identity & Access
  const [identityProvider, setIdentityProvider] = useState('Okta SSO');
  const [mfaRequired, setMfaRequired] = useState(true);

  // Audit & Compliance
  const [retentionPeriod, setRetentionPeriod] = useState('90');
  const [webhookUrl, setWebhookUrl] = useState('');

  // Notifications
  const [emailAlerts, setEmailAlerts] = useState(true);
  const [slackNotifications, setSlackNotifications] = useState(false);
  const [alertThreshold, setAlertThreshold] = useState('high');

  // Save state
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const inputClass =
    'w-full rounded-md bg-zinc-900 border border-zinc-800/50 px-3 py-2 text-sm text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-zinc-700';
  const selectClass =
    'rounded-md bg-zinc-900 border border-zinc-800/50 px-3 py-2 text-sm text-zinc-200 focus:outline-none focus:border-zinc-700';

  return (
    <div className="space-y-8 max-w-3xl">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-semibold text-zinc-100">Settings</h1>
        <p className="mt-1 text-sm text-zinc-400">
          Organization security configuration
        </p>
      </div>

      {/* 1. Organization Profile */}
      <SectionCard icon={Building2} title="Organization Profile">
        <FieldRow label="Organization Name">
          <input
            type="text"
            value={orgName}
            onChange={(e) => setOrgName(e.target.value)}
            className={`${inputClass} w-56`}
          />
        </FieldRow>
        <FieldRow
          label="Environment"
          description="Select the active deployment environment"
        >
          <div className="flex gap-3">
            {['production', 'staging', 'development'].map((env) => (
              <label
                key={env}
                className="flex items-center gap-2 cursor-pointer"
              >
                <input
                  type="radio"
                  name="environment"
                  value={env}
                  checked={environment === env}
                  onChange={() => setEnvironment(env)}
                  className="sr-only"
                />
                <span
                  className={`w-4 h-4 rounded-full border-2 flex items-center justify-center transition-colors ${
                    environment === env
                      ? 'border-emerald-500'
                      : 'border-zinc-600'
                  }`}
                >
                  {environment === env && (
                    <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  )}
                </span>
                <span className="text-xs text-zinc-300 capitalize">{env}</span>
              </label>
            ))}
          </div>
        </FieldRow>
      </SectionCard>

      {/* 2. Security Defaults */}
      <SectionCard icon={ShieldCheck} title="Security Defaults">
        <FieldRow
          label="Default Policy Mode"
          description="How policies are applied by default"
        >
          <select
            value={policyMode}
            onChange={(e) => setPolicyMode(e.target.value)}
            className={`${selectClass} w-40`}
          >
            <option value="enforce">Enforce</option>
            <option value="monitor">Monitor</option>
            <option value="permissive">Permissive</option>
          </select>
        </FieldRow>
        <FieldRow
          label="Risk Threshold"
          description={`Actions above this score require review (${riskThreshold})`}
        >
          <div className="flex items-center gap-3">
            <input
              type="range"
              min={0}
              max={100}
              value={riskThreshold}
              onChange={(e) => setRiskThreshold(Number(e.target.value))}
              className="w-32 accent-emerald-500"
            />
            <span className="text-sm font-mono text-zinc-300 w-8 text-right">
              {riskThreshold}
            </span>
          </div>
        </FieldRow>
        <FieldRow
          label="Auto-Block Threshold"
          description={`Actions above this score are auto-blocked (${autoBlockThreshold})`}
        >
          <div className="flex items-center gap-3">
            <input
              type="range"
              min={0}
              max={100}
              value={autoBlockThreshold}
              onChange={(e) => setAutoBlockThreshold(Number(e.target.value))}
              className="w-32 accent-red-500"
            />
            <span className="text-sm font-mono text-zinc-300 w-8 text-right">
              {autoBlockThreshold}
            </span>
          </div>
        </FieldRow>
      </SectionCard>

      {/* 3. Approval Rules */}
      <SectionCard icon={UserCheck} title="Approval Rules">
        <FieldRow
          label="Require approval for high-risk actions"
          description="Actions flagged as high or critical risk will require human approval"
        >
          <Toggle enabled={approveHighRisk} onChange={setApproveHighRisk} />
        </FieldRow>
        <FieldRow
          label="Require approval for production environment"
          description="All production write operations require human sign-off"
        >
          <Toggle enabled={approveProduction} onChange={setApproveProduction} />
        </FieldRow>
        <FieldRow
          label="Approval Timeout"
          description="Hours before pending approvals auto-expire"
        >
          <div className="flex items-center gap-2">
            <input
              type="number"
              min={1}
              max={168}
              value={approvalTimeout}
              onChange={(e) => setApprovalTimeout(Number(e.target.value))}
              className={`${inputClass} w-20 text-center`}
            />
            <span className="text-xs text-zinc-500">hours</span>
          </div>
        </FieldRow>
      </SectionCard>

      {/* 4. Identity & Access */}
      <SectionCard icon={Fingerprint} title="Identity & Access">
        <FieldRow
          label="Identity Provider"
          description="SSO provider for authentication"
        >
          <input
            type="text"
            value={identityProvider}
            onChange={(e) => setIdentityProvider(e.target.value)}
            className={`${inputClass} w-56`}
          />
        </FieldRow>
        <FieldRow
          label="MFA Required"
          description="Enforce multi-factor authentication for all users"
        >
          <Toggle enabled={mfaRequired} onChange={setMfaRequired} />
        </FieldRow>
      </SectionCard>

      {/* 5. Audit & Compliance */}
      <SectionCard icon={ScrollText} title="Audit & Compliance">
        <FieldRow
          label="Retention Period"
          description="How long audit logs are retained"
        >
          <select
            value={retentionPeriod}
            onChange={(e) => setRetentionPeriod(e.target.value)}
            className={`${selectClass} w-40`}
          >
            <option value="30">30 days</option>
            <option value="60">60 days</option>
            <option value="90">90 days</option>
            <option value="180">180 days</option>
            <option value="365">365 days</option>
          </select>
        </FieldRow>
        <FieldRow label="SIEM Export">
          <div className="flex items-center gap-2">
            <div className="rounded-md border border-dashed border-zinc-700 bg-zinc-900/50 px-4 py-2 flex items-center gap-2">
              <ExternalLink className="h-3.5 w-3.5 text-zinc-500" />
              <span className="text-xs text-zinc-400">
                Configure SIEM Integration
              </span>
              <span className="text-[10px] bg-amber-500/15 text-amber-400 border border-amber-500/30 px-1.5 py-0.5 rounded font-medium">
                Coming Soon
              </span>
            </div>
          </div>
        </FieldRow>
        <FieldRow
          label="Webhook URL"
          description="Send audit events to an external webhook"
        >
          <input
            type="text"
            value={webhookUrl}
            onChange={(e) => setWebhookUrl(e.target.value)}
            placeholder="https://..."
            className={`${inputClass} w-56`}
          />
        </FieldRow>
      </SectionCard>

      {/* 6. Notifications */}
      <SectionCard icon={Bell} title="Notifications">
        <FieldRow
          label="Email Alerts"
          description="Receive security alerts via email"
        >
          <Toggle enabled={emailAlerts} onChange={setEmailAlerts} />
        </FieldRow>
        <FieldRow
          label="Slack Notifications"
          description="Push alerts to a Slack channel"
        >
          <Toggle
            enabled={slackNotifications}
            onChange={setSlackNotifications}
          />
        </FieldRow>
        <FieldRow
          label="Alert Threshold"
          description="Minimum severity level for notifications"
        >
          <select
            value={alertThreshold}
            onChange={(e) => setAlertThreshold(e.target.value)}
            className={`${selectClass} w-32`}
          >
            <option value="all">All</option>
            <option value="high">High</option>
            <option value="critical">Critical</option>
          </select>
        </FieldRow>
      </SectionCard>

      {/* Save Button */}
      <div className="flex items-center gap-4 pb-8">
        <button
          onClick={handleSave}
          className="px-6 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-sm font-medium text-white transition-colors"
        >
          Save Changes
        </button>
        {saved && (
          <span className="flex items-center gap-1.5 text-sm text-emerald-400 animate-in fade-in">
            <Check className="h-4 w-4" />
            Settings saved successfully
          </span>
        )}
      </div>
    </div>
  );
}
