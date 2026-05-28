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
  Wrench,
  AlertTriangle,
  KeyRound,
  ScrollText,
  Settings,
  Shield,
} from 'lucide-react';

const navItems = [
  { label: 'Overview', href: '/', icon: LayoutDashboard },
  { label: 'Agents', href: '/agents', icon: Bot },
  { label: 'Sessions', href: '/sessions', icon: Activity },
  { label: 'Approvals', href: '/approvals', icon: ShieldCheck },
  { label: 'Policies', href: '/policies', icon: FileText },
  { label: 'Tools', href: '/tools', icon: Wrench },
  { label: 'Threats', href: '/threats', icon: AlertTriangle },
  { label: 'Secrets', href: '/secrets', icon: KeyRound },
  { label: 'Audit Log', href: '/audit', icon: ScrollText },
  { label: 'Settings', href: '/settings', icon: Settings },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="fixed left-0 top-0 h-screen w-60 bg-black border-r border-zinc-800/50 flex flex-col z-30">
      {/* Logo */}
      <div className="px-5 py-5 border-b border-zinc-800/50">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="w-8 h-8 bg-cyan-500/10 border border-cyan-500/20 rounded-lg flex items-center justify-center">
            <Shield className="w-4 h-4 text-cyan-400" />
          </div>
          <div>
            <span className="text-sm font-semibold text-zinc-100 tracking-tight block">Veil</span>
            <span className="text-[10px] text-zinc-500 tracking-wide uppercase">Agent Runtime Security</span>
          </div>
        </Link>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {navItems.map((item) => {
          const isActive = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors group',
                isActive
                  ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20'
                  : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900 border border-transparent'
              )}
            >
              <item.icon className={cn('w-4 h-4 flex-shrink-0', isActive ? 'text-cyan-400' : 'text-zinc-500 group-hover:text-zinc-400')} />
              {item.label}
            </Link>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="px-5 py-4 border-t border-zinc-800/50">
        <p className="text-[10px] text-zinc-600 tracking-wide">Protected by Veil</p>
      </div>
    </aside>
  );
}
