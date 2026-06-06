'use client';

import { Detection } from '@/lib/api';
import { formatTimestamp } from '@/lib/utils';
import { StatusBadge } from '@/components/ui/StatusBadge';

export function DetectionTable({ detections }: { detections: Detection[] }) {
  return (
    <section className="veil-panel overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-left">
              <th className="veil-label px-5 py-3 font-medium">Time</th>
              <th className="veil-label px-5 py-3 font-medium">Type</th>
              <th className="veil-label px-5 py-3 font-medium">Label</th>
              <th className="veil-label px-5 py-3 font-medium">Severity</th>
              <th className="veil-label px-5 py-3 font-medium">Evidence</th>
              <th className="veil-label px-5 py-3 font-medium">Tool Call</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {detections.map((detection) => (
              <tr key={detection.id} className="align-top hover:bg-[var(--muted)]">
                <td className="whitespace-nowrap px-5 py-4 text-[var(--muted-foreground)]">{formatTimestamp(detection.created_at)}</td>
                <td className="px-5 py-4 font-mono text-xs text-[var(--foreground)]">{detection.detection_type}</td>
                <td className="px-5 py-4 font-mono text-xs text-[var(--foreground)]">{detection.label}</td>
                <td className="px-5 py-4"><StatusBadge status={detection.severity} /></td>
                <td className="min-w-72 px-5 py-4 font-mono text-xs text-[var(--muted-foreground)]">{detection.evidence}</td>
                <td className="px-5 py-4 font-mono text-xs text-[var(--muted-foreground)]">{detection.tool_call_id}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {detections.length === 0 && <div className="px-5 py-12 text-center text-sm text-[var(--muted-foreground)]">No detections recorded.</div>}
    </section>
  );
}
