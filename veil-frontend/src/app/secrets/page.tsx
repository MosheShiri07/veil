'use client';

import { mockSecrets } from '@/lib/mock-data';
import { formatTimestamp } from '@/lib/utils';
import { Shield, Eye, KeyRound, Lock, ArrowRight } from 'lucide-react';

const actionBadgeStyles: Record<string, string> = {
  masked: 'bg-cyan-500/15 text-cyan-400 border border-cyan-500/30',
  blocked: 'bg-red-500/15 text-red-400 border border-red-500/30',
  redacted: 'bg-amber-500/15 text-amber-400 border border-amber-500/30',
};

export default function SecretsPage() {
  const totalSecrets = mockSecrets.length;
  const piiMasked = mockSecrets.filter(
    (s) => s.type.startsWith('PII') && s.action === 'masked'
  ).length;
  const apiKeysBlocked = mockSecrets.filter(
    (s) =>
      (s.type.includes('API Key') ||
        s.type.includes('AWS') ||
        s.type.includes('OAuth')) &&
      (s.action === 'blocked' || s.action === 'redacted')
  ).length;
  const credentialsRedacted = mockSecrets.filter(
    (s) =>
      s.type.includes('Credential') ||
      (s.type.includes('Token') && s.action === 'redacted')
  ).length;

  const stats = [
    {
      label: 'Total Detected',
      value: totalSecrets,
      icon: Shield,
      color: 'text-violet-400',
      bg: 'bg-violet-500/10 border-violet-500/20',
    },
    {
      label: 'PII Masked',
      value: piiMasked,
      icon: Eye,
      color: 'text-cyan-400',
      bg: 'bg-cyan-500/10 border-cyan-500/20',
    },
    {
      label: 'API Keys Blocked',
      value: apiKeysBlocked,
      icon: KeyRound,
      color: 'text-red-400',
      bg: 'bg-red-500/10 border-red-500/20',
    },
    {
      label: 'Credentials Redacted',
      value: credentialsRedacted,
      icon: Lock,
      color: 'text-amber-400',
      bg: 'bg-amber-500/10 border-amber-500/20',
    },
  ];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-semibold text-zinc-100">
          Secrets &amp; Data Protection
        </h1>
        <p className="mt-1 text-sm text-zinc-400">
          Monitor how Veil protects sensitive data in agent contexts
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className={`rounded-lg border p-4 ${stat.bg}`}
          >
            <div className="flex items-center gap-3">
              <stat.icon className={`h-5 w-5 ${stat.color}`} />
              <div>
                <p className="text-2xl font-semibold text-zinc-100">
                  {stat.value}
                </p>
                <p className="text-xs text-zinc-400">{stat.label}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Protection Events */}
      <div>
        <h2 className="text-lg font-medium text-zinc-200 mb-4">
          Protection Events
        </h2>
        <div className="space-y-4">
          {mockSecrets.map((secret) => (
            <div
              key={secret.id}
              className="rounded-lg border border-zinc-800/50 bg-zinc-950 p-5"
            >
              {/* Top row: type + action badge */}
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-3">
                  <span className="text-sm font-bold text-zinc-100">
                    {secret.type}
                  </span>
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${actionBadgeStyles[secret.action]}`}
                  >
                    {secret.action.charAt(0).toUpperCase() +
                      secret.action.slice(1)}
                  </span>
                </div>
                <span className="text-xs text-zinc-500">
                  {formatTimestamp(secret.timestamp)}
                </span>
              </div>

              {/* Meta row */}
              <div className="flex flex-wrap gap-x-6 gap-y-1 text-xs text-zinc-400 mb-4">
                <span>
                  <span className="text-zinc-500">Agent:</span>{' '}
                  {secret.agentName}
                </span>
                <span>
                  <span className="text-zinc-500">Detected In:</span>{' '}
                  {secret.detectedIn}
                </span>
              </div>

              {/* Context */}
              <p className="text-xs text-zinc-500 mb-4">{secret.context}</p>

              {/* Before / After Diff Block */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {/* Original */}
                <div className="rounded-md border border-red-500/20 bg-red-950/30 p-3">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="inline-block w-2 h-2 rounded-full bg-red-400" />
                    <span className="text-[11px] font-medium uppercase tracking-wider text-red-400">
                      Original
                    </span>
                  </div>
                  <code className="block text-sm font-mono text-red-300/90 break-all">
                    {secret.originalPreview}
                  </code>
                </div>

                {/* Arrow for md+ */}
                <div className="hidden md:flex absolute left-1/2 -translate-x-1/2 items-center pointer-events-none" style={{ display: 'none' }}>
                  <ArrowRight className="h-4 w-4 text-zinc-600" />
                </div>

                {/* Protected */}
                <div className="rounded-md border border-emerald-500/20 bg-emerald-950/30 p-3">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="inline-block w-2 h-2 rounded-full bg-emerald-400" />
                    <span className="text-[11px] font-medium uppercase tracking-wider text-emerald-400">
                      Protected
                    </span>
                  </div>
                  <code className="block text-sm font-mono text-emerald-300/90 break-all">
                    {secret.maskedValue}
                  </code>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
