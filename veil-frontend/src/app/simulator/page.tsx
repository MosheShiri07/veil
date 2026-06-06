import { DemoSimulator } from '@/components/security/DemoSimulator';

export default function SimulatorPage() {
  return (
    <div className="veil-page space-y-10">
      <header className="border-b pb-8">
        <p className="veil-label mb-4 text-[var(--accent)]">Runtime Simulator</p>
        <h1 className="veil-heading-lg text-[var(--foreground)]">Demo Simulator</h1>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-[var(--muted-foreground)]">Run generic AI-agent security scenarios through the same guard pipeline used by the API.</p>
      </header>
      <DemoSimulator />
    </div>
  );
}
