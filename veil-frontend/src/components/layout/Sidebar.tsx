'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import {
  LayoutDashboard,
  Bot,
  Activity,
  ShieldCheck,
  FileText,
  ScrollText,
  Shield,
  Plug,
  Radar,
  TerminalSquare,
} from 'lucide-react';

const navItems = [
  { label: 'Overview', href: '/', icon: LayoutDashboard },
  { label: 'Agents', href: '/agents', icon: Bot },
  { label: 'Activity', href: '/activity', icon: Activity },
  { label: 'Approvals', href: '/approvals', icon: ShieldCheck },
  { label: 'Policies', href: '/policies', icon: FileText },
  { label: 'Audit Log', href: '/audit', icon: ScrollText },
  { label: 'Detections', href: '/detections', icon: Radar },
  { label: 'Simulator', href: '/simulator', icon: TerminalSquare },
  { label: 'Integrations', href: '/integrations', icon: Plug },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="fixed left-0 top-0 z-30 flex h-screen w-60 flex-col border-r bg-[var(--background)]">
      {/* Logo */}
      <div className="border-b px-5 py-6">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center border border-[var(--accent)]">
            <Shield className="h-4 w-4 text-[var(--accent)]" strokeWidth={1.5} />
          </div>
          <div>
            <span className="block text-lg font-black leading-none text-[var(--foreground)]">Veil</span>
            <span className="veil-label mt-1 block text-[9px]">Agent Runtime</span>
          </div>
        </Link>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-6">
        {navItems.map((item) => {
          const isActive = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'group flex min-h-11 items-center gap-3 border-l-2 px-3 py-2 text-sm font-semibold uppercase transition-colors',
                isActive
                  ? 'border-[var(--accent)] bg-[var(--muted)] text-[var(--foreground)]'
                  : 'border-transparent text-[var(--muted-foreground)] hover:border-[var(--border)] hover:text-[var(--foreground)]'
              )}
            >
              <item.icon className={cn('h-4 w-4 flex-shrink-0', isActive ? 'text-[var(--accent)]' : 'text-[var(--muted-foreground)] group-hover:text-[var(--foreground)]')} strokeWidth={1.5} />
              {item.label}
            </Link>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="border-t px-5 py-5">
        <p className="veil-label text-[10px]">Protected by Veil</p>
      </div>
    </aside>
  );
}
