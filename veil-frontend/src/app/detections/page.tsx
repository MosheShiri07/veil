'use client';

import { useEffect, useState } from 'react';
import { api, Detection } from '@/lib/api';
import { DetectionTable } from '@/components/security/DetectionTable';

export default function DetectionsPage() {
  const [detections, setDetections] = useState<Detection[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    api.detections()
      .then((items) => {
        if (!cancelled) setDetections(items);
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
        <p className="veil-label mb-4 text-[var(--accent)]">Runtime Findings</p>
        <h1 className="veil-heading-lg text-[var(--foreground)]">Detections</h1>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-[var(--muted-foreground)]">Prompt injection attempts, secrets, PII, internal network markers, and unauthorized scope findings captured from guarded tool calls.</p>
      </header>

      {error && <div className="border border-[var(--danger)]/40 px-4 py-3 text-sm text-red-300">{error}</div>}
      <DetectionTable detections={detections} />
    </div>
  );
}
