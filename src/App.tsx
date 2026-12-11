import { useCallback, useEffect, useState } from 'react';
import {
  BookmarkCheck,
  Globe,
  Globe2,
  KeyRound,
  Loader2,
  MailSearch,
  Shield,
  TrendingUp,
  X,
} from 'lucide-react';
import { BreachExplorer } from './components/BreachExplorer';
import { CybercrimeEconomyTracker } from './components/CybercrimeEconomyTracker';
import { DomainScanner } from './components/DomainScanner';
import { EmailScanner } from './components/EmailScanner';
import { LoginPage } from './components/LoginPage';
import { Navbar } from './components/Navbar';
import { PasswordScanner } from './components/PasswordScanner';
import { WatchlistPanel } from './components/WatchlistPanel';
import type { AuthConfig, AuthUser, HealthStatus, ScanRecord, WatchlistItem } from './types';
import { api } from './utils/api';
import { signOutFirebase } from './utils/firebase';

type TabId = 'email' | 'domain' | 'password' | 'catalog' | 'watchlist' | 'economy';

export function App() {
  const [authChecking, setAuthChecking] = useState(true);
  const [authConfig, setAuthConfig] = useState<AuthConfig | null>(null);
  const [authLoadError, setAuthLoadError] = useState<string | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);

  const [activeTab, setActiveTab] = useState<TabId>('email');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [watchlist, setWatchlist] = useState<WatchlistItem[]>([]);
  const [scans, setScans] = useState<ScanRecord[]>([]);

  const refreshTelemetry = useCallback(async () => {
    try {
      const [h, w, s] = await Promise.all([api.getHealth(), api.getWatchlist(), api.getScans()]);
      setHealth(h);
      setWatchlist(w.items);
      setScans(s.scans);
    } catch {
      // Ignore transient startup failure
    }
  }, []);

  useEffect(() => {
    let active = true;
    const loadSession = async () => {
      let lastErr: unknown = null;
      for (let attempt = 0; attempt < 3; attempt += 1) {
        try {
          const [cfg, me] = await Promise.all([api.getAuthConfig(), api.getMe()]);
          if (!active) return;
          setAuthConfig(cfg);
          setAuthLoadError(null);
          setUser(me.authenticated ? me.user : null);
          setAuthChecking(false);
          return;
        } catch (err) {
          lastErr = err;
          if (attempt < 2) {
            await new Promise((r) => setTimeout(r, 600));
          }
        }
      }
      if (active) {
        setAuthLoadError(
          lastErr instanceof Error ? lastErr.message : 'Unable to reach Express backend API.'
        );
        setUser(null);
        setAuthChecking(false);
      }
    };
    loadSession();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (user) {
      refreshTelemetry();
    }
  }, [user, refreshTelemetry]);

  const handleLogout = async () => {
    await Promise.all([
      api.logout().catch(() => {}),
      signOutFirebase(authConfig?.firebaseConfig || null),
    ]);
    setUser(null);
  };

  if (authChecking) {
    return (
      <div className="cyber-grid flex min-h-screen items-center justify-center bg-[#070B14] text-slate-300">
        <div className="flex items-center gap-3 text-sm">
          <Loader2 className="h-5 w-5 animate-spin text-cyan-400" />
          <span>Loading BreachDetective session...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <LoginPage
        authConfig={authConfig}
        authLoadError={authLoadError}
        onLoginSuccess={(u) => setUser(u)}
      />
    );
  }

  const breachTabs: Array<{ id: TabId; label: string; icon: typeof MailSearch; badge?: number }> = [
    { id: 'email', label: 'Email Scanner', icon: MailSearch },
    { id: 'domain', label: 'Website / Domain Check', icon: Globe },
    { id: 'password', label: 'Password k-Anonymity', icon: KeyRound },
    { id: 'catalog', label: 'Breach Catalog & Pulse', icon: Globe2 },
    { id: 'watchlist', label: 'Watchlist & Logs', icon: BookmarkCheck, badge: watchlist.length },
  ];

  const securityIntelTabs: Array<{ id: TabId; label: string; icon: typeof TrendingUp }> = [
    { id: 'economy', label: 'Cybercrime Economy Tracker', icon: TrendingUp },
  ];

  const selectTab = (id: TabId) => {
    setActiveTab(id);
    setSidebarOpen(false);
  };

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col justify-between px-4 py-6 sm:px-5">
      <div className="space-y-7">
        <div>
          <div className="px-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
            Breach Intelligence
          </div>
          <div className="mt-2.5 space-y-1.5">
            {breachTabs.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => selectTab(tab.id)}
                  className={`flex w-full items-center justify-between gap-2.5 rounded-xl px-3.5 py-3 text-left text-sm font-medium transition ${
                    active
                      ? 'border border-cyan-500/40 bg-cyan-500/15 text-cyan-300 shadow-[0_0_16px_rgba(34,211,238,0.12)]'
                      : 'border border-transparent text-slate-300 hover:border-slate-800 hover:bg-slate-900/70 hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="h-[18px] w-[18px] shrink-0" />
                    <span>{tab.label}</span>
                  </span>
                  {typeof tab.badge === 'number' && tab.badge > 0 && (
                    <span className="rounded-full bg-cyan-500/20 px-2 py-0.5 font-mono text-xs text-cyan-300">
                      {tab.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <div className="px-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
            Security Intelligence
          </div>
          <div className="mt-2.5 space-y-1.5">
            {securityIntelTabs.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => selectTab(tab.id)}
                  className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-left text-sm font-medium transition ${
                    active
                      ? 'border border-cyan-500/40 bg-cyan-500/15 text-cyan-300 shadow-[0_0_16px_rgba(34,211,238,0.12)]'
                      : 'border border-transparent text-slate-300 hover:border-slate-800 hover:bg-slate-900/70 hover:text-white'
                  }`}
                >
                  <Icon className="h-[18px] w-[18px] shrink-0" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-slate-800 bg-[#070B14] p-4 text-xs text-slate-400">
        <div className="font-semibold text-slate-200">Session Telemetry</div>
        <div className="mt-2 flex justify-between">
          <span>Monitored:</span>
          <span className="font-mono text-sm font-semibold text-cyan-300">{watchlist.length}</span>
        </div>
        <div className="mt-1 flex justify-between">
          <span>Recent Scans:</span>
          <span className="font-mono text-sm font-semibold text-white">{scans.length}</span>
        </div>
      </div>
    </div>
  );

  return (
    <div className="cyber-grid min-h-screen bg-[#070B14] text-slate-100">
      <Navbar
        health={health}
        user={user}
        onLogout={handleLogout}
        onToggleSidebar={() => setSidebarOpen((v) => !v)}
      />

      <div className="flex w-full">
        {/* Desktop Persistent Sidebar */}
        <aside className="hidden w-72 shrink-0 border-r border-slate-800/80 bg-[#090E1A]/90 lg:block">
          <div className="sticky top-[69px] h-[calc(100vh-69px)] overflow-y-auto">
            {renderSidebarContent()}
          </div>
        </aside>

        {/* Mobile Drawer Sidebar */}
        {sidebarOpen && (
          <div className="fixed inset-0 z-40 flex lg:hidden">
            <div
              className="fixed inset-0 bg-black/70 backdrop-blur-xs"
              onClick={() => setSidebarOpen(false)}
            />
            <aside className="relative z-50 flex w-72 flex-col border-r border-slate-800 bg-[#090E1A]">
              <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
                <span className="font-display text-sm font-bold text-white">Navigation</span>
                <button
                  type="button"
                  onClick={() => setSidebarOpen(false)}
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto">{renderSidebarContent()}</div>
            </aside>
          </div>
        )}

        {/* Main Workspace Content */}
        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl">
          {activeTab !== 'economy' && (
            <section className="mb-8 flex flex-col justify-between gap-6 rounded-2xl border border-slate-800/80 bg-gradient-to-br from-[#0D1426] via-[#0A101F] to-[#070B14] p-6 sm:p-8 lg:flex-row lg:items-center">
              <div className="max-w-2xl">
                <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300">
                  <Shield className="h-3.5 w-3.5" />
                  <span>Powered by XposedOrNot Free API &amp; MongoDB</span>
                </div>
                <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
                  Real-Time Email, Domain &amp; Password Breach Detection
                </h1>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-400 sm:text-base">
                  Check any email address live with breach analytics, inspect exposed websites
                  &amp; password hash quality, screen passwords locally via SHA-1/NTLM
                  k-Anonymity, and track remediation in your MongoDB watchlist.
                </p>
              </div>

              <div className="grid grid-cols-3 gap-3 text-center sm:w-auto">
                <div className="rounded-xl border border-slate-800 bg-[#070B14]/90 px-4 py-3">
                  <div className="font-display text-2xl font-bold text-cyan-300">
                    {watchlist.length}
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-400">Monitored</div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-[#070B14]/90 px-4 py-3">
                  <div className="font-display text-2xl font-bold text-white">{scans.length}</div>
                  <div className="mt-0.5 text-[11px] text-slate-400">Recent Scans</div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-[#070B14]/90 px-4 py-3">
                  <div className="font-display text-2xl font-bold text-emerald-300">LIVE</div>
                  <div className="mt-0.5 text-[11px] text-slate-400">No Key Needed</div>
                </div>
              </div>
            </section>
          )}

          {activeTab === 'email' && (
            <EmailScanner
              onScanComplete={refreshTelemetry}
              onWatchlistAdded={refreshTelemetry}
            />
          )}
          {activeTab === 'domain' && <DomainScanner onScanComplete={refreshTelemetry} />}
          {activeTab === 'password' && <PasswordScanner onScanComplete={refreshTelemetry} />}
          {activeTab === 'catalog' && <BreachExplorer />}
          {activeTab === 'watchlist' && (
            <WatchlistPanel
              watchlist={watchlist}
              scans={scans}
              onRefresh={refreshTelemetry}
            />
          )}
          {activeTab === 'economy' && <CybercrimeEconomyTracker />}

          <footer className="mt-12 border-t border-slate-800/70 py-6 text-center text-xs text-slate-500">
            BreachDetective • MERN Stack (MongoDB, Express, React, Node.js) • Breach intelligence
            by{' '}
            <a
              href="https://xposedornot.com"
              target="_blank"
              rel="noreferrer"
              className="text-cyan-400 hover:underline"
            >
              XposedOrNot
            </a>{' '}
            (MIT) &amp;{' '}
            <a
              href="https://haveibeenpwned.com/Passwords"
              target="_blank"
              rel="noreferrer"
              className="text-cyan-400 hover:underline"
            >
              Pwned Passwords k-Anonymity
            </a>
          </footer>
          </div>
        </main>
      </div>
    </div>
  );
}

export default App;
