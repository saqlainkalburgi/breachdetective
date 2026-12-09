import { CheckCircle2, Database, ShieldAlert } from 'lucide-react';
import type { HealthStatus } from '../types';

interface NavbarProps {
  health: HealthStatus | null;
}

export function Navbar({ health }: NavbarProps) {
  const mongoOk = Boolean(health?.database?.connected);

  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#070B14]/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-500/30 bg-cyan-500/10 text-cyan-400 shadow-[0_0_20px_rgba(34,211,238,0.15)]">
            <ShieldAlert className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-display text-lg font-bold tracking-tight text-white">
                BreachDetective
              </span>
              <span className="hidden rounded border border-slate-700 bg-slate-800/80 px-1.5 py-0.5 font-mono text-[10px] text-slate-300 sm:inline-block">
                MERN + XposedOrNot
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Free real-time breach analytics, domain checks &amp; k-Anonymity password screening
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <div
            title={
              mongoOk
                ? 'Connected to MongoDB via Mongoose'
                : 'MongoDB not reachable locally — running in memory fallback until MONGODB_URI is available'
            }
            className={`hidden items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium md:flex ${
              mongoOk
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                : 'border-amber-500/30 bg-amber-500/10 text-amber-300'
            }`}
          >
            <Database className="h-3.5 w-3.5" />
            <span>{mongoOk ? 'MongoDB Connected' : 'Fallback Store'}</span>
          </div>

          <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300">
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>XposedOrNot Live (No Key)</span>
          </div>
        </div>
      </div>
    </header>
  );
}
