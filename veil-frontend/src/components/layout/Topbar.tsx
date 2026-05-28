'use client';
import { useState } from 'react';
import { cn } from '@/lib/utils';
import { Search, Bell, ChevronDown } from 'lucide-react';

const environments = ['Production', 'Staging', 'Development'];

export function Topbar() {
  const [envOpen, setEnvOpen] = useState(false);
  const [selectedEnv, setSelectedEnv] = useState('Production');

  return (
    <header className="h-14 bg-black/80 backdrop-blur-sm border-b border-zinc-800/50 flex items-center justify-between px-6 flex-shrink-0">
      {/* Left: Live status */}
      <div className="flex items-center gap-2 text-sm">
        <span className="relative flex h-2 w-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
          <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
        </span>
        <span className="text-zinc-400">
          Veil is enforcing <span className="text-zinc-200 font-medium">18 active policies</span> across <span className="text-zinc-200 font-medium">7 agents</span>
        </span>
      </div>

      {/* Center: Search */}
      <div className="flex-1 max-w-md mx-8">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
          <input
            type="text"
            placeholder="Search agents, policies, events..."
            className="w-full bg-zinc-900/50 border border-zinc-800/50 rounded-lg pl-10 pr-4 py-1.5 text-sm text-zinc-300 placeholder:text-zinc-600 focus:outline-none focus:border-zinc-700 focus:ring-1 focus:ring-zinc-700 transition-colors"
          />
        </div>
      </div>

      {/* Right: Env selector, Bell, Avatar */}
      <div className="flex items-center gap-4">
        {/* Environment Selector */}
        <div className="relative">
          <button
            onClick={() => setEnvOpen(!envOpen)}
            className="flex items-center gap-2 px-3 py-1.5 bg-zinc-900/50 border border-zinc-800/50 rounded-lg text-xs font-medium text-zinc-400 hover:text-zinc-300 hover:border-zinc-700 transition-colors"
          >
            <span className={cn(
              'w-1.5 h-1.5 rounded-full',
              selectedEnv === 'Production' ? 'bg-emerald-400' : selectedEnv === 'Staging' ? 'bg-amber-400' : 'bg-zinc-500'
            )} />
            {selectedEnv}
            <ChevronDown className="w-3 h-3" />
          </button>
          {envOpen && (
            <div className="absolute right-0 top-full mt-1 w-40 bg-zinc-900 border border-zinc-800 rounded-lg shadow-xl py-1 z-50">
              {environments.map((env) => (
                <button
                  key={env}
                  onClick={() => { setSelectedEnv(env); setEnvOpen(false); }}
                  className={cn(
                    'w-full flex items-center gap-2 px-3 py-2 text-xs text-left transition-colors',
                    selectedEnv === env ? 'text-zinc-100 bg-zinc-800/50' : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/30'
                  )}
                >
                  <span className={cn(
                    'w-1.5 h-1.5 rounded-full',
                    env === 'Production' ? 'bg-emerald-400' : env === 'Staging' ? 'bg-amber-400' : 'bg-zinc-500'
                  )} />
                  {env}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Notifications */}
        <button className="relative p-2 text-zinc-500 hover:text-zinc-300 transition-colors">
          <Bell className="w-4 h-4" />
          <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 bg-red-400 rounded-full" />
        </button>

        {/* User Avatar */}
        <div className="w-8 h-8 bg-zinc-800 border border-zinc-700/50 rounded-full flex items-center justify-center">
          <span className="text-xs font-medium text-zinc-300">MS</span>
        </div>
      </div>
    </header>
  );
}
