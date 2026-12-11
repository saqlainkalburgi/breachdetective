import { CheckCircle2, Database, LogOut, Menu } from 'lucide-react';
import type { AuthUser, HealthStatus } from '../types';
import { BrandLogo } from './BrandLogo';

interface NavbarProps {
  health: HealthStatus | null;
  user: AuthUser;
  onLogout: () => void;
  onToggleSidebar?: () => void;
}

export function Navbar({ health, user, onLogout, onToggleSidebar }: NavbarProps) {
  const mongoOk = Boolean(health?.database?.connected);
  const initials = (user.name || user.email || 'U')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#070B14]/95 backdrop-blur-md">
      <div className="flex min-h-[68px] w-full items-center justify-between gap-4 px-4 py-3 sm:px-5 lg:pr-8">
        <div className="flex items-center gap-3">
          {onToggleSidebar && (
            <button
              type="button"
              onClick={onToggleSidebar}
              aria-label="Toggle navigation sidebar"
              className="rounded-lg border border-slate-800 bg-[#0D1322] p-2 text-slate-300 hover:border-cyan-500/40 hover:text-white lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
          )}
          <BrandLogo
            size="md"
            badge="MERN + XposedOrNot"
            subtitle="Real-time breach intelligence & exposure analytics"
          />
        </div>

        <div className="flex items-center gap-2.5">
          <div
            title={
              mongoOk
                ? 'Connected to MongoDB via Mongoose'
                : 'MongoDB not reachable locally — running in memory fallback until MONGODB_URI is available'
            }
            className={`hidden items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium lg:flex ${
              mongoOk
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                : 'border-amber-500/30 bg-amber-500/10 text-amber-300'
            }`}
          >
            <Database className="h-3.5 w-3.5" />
            <span>{mongoOk ? 'MongoDB' : 'Fallback'}</span>
          </div>

          <div className="hidden items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300 md:inline-flex">
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>XposedOrNot Live</span>
          </div>

          <div className="flex items-center gap-2.5 rounded-xl border border-slate-800 bg-[#0D1322] py-1 pr-2 pl-2.5">
            {user.picture ? (
              <img
                src={user.picture}
                alt={user.name}
                referrerPolicy="no-referrer"
                className="h-7 w-7 rounded-full border border-slate-700 object-cover"
              />
            ) : (
              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-cyan-500/20 font-display text-xs font-bold text-cyan-300">
                {initials}
              </div>
            )}
            <div className="hidden text-left sm:block">
              <div className="text-xs font-semibold text-white">{user.name}</div>
              <div className="text-[10px] text-slate-400">{user.email}</div>
            </div>
            <button
              type="button"
              onClick={onLogout}
              title="Sign out"
              className="ml-1 inline-flex items-center gap-1 rounded-lg border border-slate-700/80 bg-slate-900 px-2.5 py-1 text-xs font-medium text-slate-300 transition hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-200"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
