import { useCallback, useEffect, useState } from 'react';
import { BookmarkCheck, Globe, Globe2, KeyRound, Loader2, MailSearch, Shield } from 'lucide-react';
import { BreachExplorer } from './components/BreachExplorer';
import { DomainScanner } from './components/DomainScanner';
import { EmailScanner } from './components/EmailScanner';
import { LoginPage } from './components/LoginPage';
import { Navbar } from './components/Navbar';
import { PasswordScanner } from './components/PasswordScanner';
import { WatchlistPanel } from './components/WatchlistPanel';
import type { AuthConfig, AuthUser, HealthStatus, ScanRecord, WatchlistItem } from './types';
import { api } from './utils/api';
import { signOutFirebase } from './utils/firebase';

type TabId = 'email' | 'domain' | 'password' | 'catalog' | 'watchlist';

export function App() {
  const [authChecking, setAuthChecking] = useState(true);
  const [authConfig, setAuthConfig] = useState<AuthConfig | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);

  const [activeTab, setActiveTab] = useState<TabId>('email');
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
    Promise.all([api.getAuthConfig(), api.getMe()])
      .then(([cfg, me]) => {
        if (!active) return;
        setAuthConfig(cfg);
        setUser(me.authenticated ? me.user : null);
      })
      .catch(() => {
        if (active) setUser(null);
      })
      .finally(() => {
        if (active) setAuthChecking(false);
      });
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
    return <LoginPage authConfig={authConfig} onLoginSuccess={(u) => setUser(u)} />;
  }

  const tabs: Array<{ id: TabId; label: string; icon: typeof MailSearch; badge?: number }> = [
    { id: 'email', label: 'Email Scanner', icon: MailSearch },
    { id: 'domain', label: 'Website / Domain Check', icon: Globe },
    { id: 'password', label: 'Password k-Anonymity', icon: KeyRound },
    { id: 'catalog', label: 'Breach Catalog & Pulse', icon: Globe2 },
    { id: 'watchlist', label: 'Watchlist & Logs', icon: BookmarkCheck, badge: watchlist.length },
  ];

  return (
    <div className="cyber-grid min-h-screen bg-[#070B14] text-slate-100">
      <Navbar health={health} user={user} onLogout={handleLogout} />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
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
              Check any email address live with breach analytics, inspect exposed websites &amp;
              password hash quality, screen passwords locally via SHA-1/NTLM k-Anonymity, and track
              remediation in your MongoDB watchlist — completely free, no API key required.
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

        <nav className="mb-6 flex flex-wrap gap-2 border-b border-slate-800/80 pb-3">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition sm:text-sm ${
                  active
                    ? 'border border-cyan-500/40 bg-cyan-500/15 text-cyan-300 shadow-[0_0_20px_rgba(34,211,238,0.12)]'
                    : 'border border-transparent text-slate-400 hover:border-slate-800 hover:bg-slate-900/60 hover:text-slate-200'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{tab.label}</span>
                {typeof tab.badge === 'number' && tab.badge > 0 && (
                  <span className="rounded-full bg-cyan-500/20 px-2 py-0.5 font-mono text-[10px] text-cyan-300">
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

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
      </main>

      <footer className="mt-12 border-t border-slate-800/70 py-6 text-center text-xs text-slate-500">
        BreachDetective • MERN Stack (MongoDB, Express, React, Node.js) • Breach intelligence by{' '}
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
  );
}

export default App;
