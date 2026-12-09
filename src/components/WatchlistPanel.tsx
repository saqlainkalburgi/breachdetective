import { useState } from 'react';
import { CheckSquare, Clock, Plus, RefreshCw, Square, Trash2 } from 'lucide-react';
import type { ScanRecord, WatchlistItem } from '../types';
import { api } from '../utils/api';
import { SeverityBadge } from './SeverityBadge';

interface WatchlistPanelProps {
  watchlist: WatchlistItem[];
  scans: ScanRecord[];
  onRefresh: () => void;
}

export function WatchlistPanel({ watchlist, scans, onRefresh }: WatchlistPanelProps) {
  const [email, setEmail] = useState('');
  const [label, setLabel] = useState('');
  const [adding, setAdding] = useState(false);
  const [recheckingId, setRecheckingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setAdding(true);
    setError(null);
    try {
      await api.addToWatchlist(email.trim(), label.trim() || 'Monitored Account');
      setEmail('');
      setLabel('');
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add account to MongoDB watchlist.');
    } finally {
      setAdding(false);
    }
  };

  const handleRecheck = async (id: string) => {
    setRecheckingId(id);
    try {
      await api.recheckWatchlist(id);
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to re-check entry.');
    } finally {
      setRecheckingId(null);
    }
  };

  const handleToggleStep = async (id: string, stepId: string) => {
    await api.toggleRemediation(id, stepId);
    onRefresh();
  };

  const handleRemove = async (id: string) => {
    await api.removeWatchlist(id);
    onRefresh();
  };

  const handleClearScans = async () => {
    await api.clearScans();
    onRefresh();
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="space-y-6 lg:col-span-8">
        <div className="rounded-2xl border border-slate-800 bg-[#0D1322] p-6">
          <h2 className="font-display text-xl font-semibold text-white">
            Monitored Accounts Watchlist
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Persisted in MongoDB via Mongoose. Scans live via XposedOrNot and tracks your
            remediation checklist per account.
          </p>

          <form onSubmit={handleAdd} className="mt-4 grid gap-3 sm:grid-cols-12">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="account@company.com"
              className="rounded-xl border border-slate-700 bg-[#070B14] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none sm:col-span-5"
            />
            <input
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="Label (e.g. Work Email)"
              className="rounded-xl border border-slate-700 bg-[#070B14] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none sm:col-span-4"
            />
            <button
              type="submit"
              disabled={adding}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-cyan-500 px-4 py-2.5 text-xs font-semibold text-slate-950 hover:bg-cyan-400 disabled:opacity-60 sm:col-span-3"
            >
              <Plus className="h-4 w-4" />
              <span>{adding ? 'Adding...' : 'Add & Scan'}</span>
            </button>
          </form>

          {error && (
            <div className="mt-3 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200">
              {error}
            </div>
          )}
        </div>

        {watchlist.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-800 bg-[#0D1322]/50 p-10 text-center text-sm text-slate-400">
            No monitored accounts yet. Add an email above or click{' '}
            <strong className="text-slate-200">Monitor in Watchlist</strong> after any email scan.
          </div>
        ) : (
          <div className="space-y-4">
            {watchlist.map((item) => {
              const totalSteps = item.remediationSteps.length;
              const completedSteps = item.remediationSteps.filter((s) => s.completed).length;
              return (
                <div
                  key={item._id}
                  className="rounded-2xl border border-slate-800 bg-[#0D1322] p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display text-base font-semibold text-white">
                          {item.label}
                        </span>
                        <SeverityBadge severity={item.severity} />
                      </div>
                      <div className="mt-1 font-mono text-xs text-cyan-300">{item.email}</div>
                      <div className="mt-1 text-xs text-slate-400">
                        {item.breachCount} breaches • {item.pasteCount} pastes • Risk{' '}
                        {item.riskScore}/100 • Checked{' '}
                        {new Date(item.lastCheckedAt).toLocaleString()}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleRecheck(item._id)}
                        disabled={recheckingId === item._id}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-300 hover:border-cyan-500/40 hover:text-cyan-300"
                      >
                        <RefreshCw
                          className={`h-3.5 w-3.5 ${
                            recheckingId === item._id ? 'animate-spin' : ''
                          }`}
                        />
                        <span>Re-scan</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemove(item._id)}
                        aria-label="Remove watchlist entry"
                        className="rounded-lg border border-slate-800 p-1.5 text-slate-400 hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-300"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {totalSteps > 0 && (
                    <div className="mt-4 border-t border-slate-800/80 pt-4">
                      <div className="mb-2 flex items-center justify-between text-xs text-slate-400">
                        <span>Remediation Checklist</span>
                        <span className="font-mono text-slate-300">
                          {completedSteps}/{totalSteps} completed
                        </span>
                      </div>
                      <div className="space-y-1.5">
                        {item.remediationSteps.map((step) => (
                          <button
                            key={step.id}
                            type="button"
                            onClick={() => handleToggleStep(item._id, step.id)}
                            className="flex w-full items-center gap-2.5 rounded-lg border border-slate-800/80 bg-[#070B14] px-3 py-2 text-left text-xs transition hover:border-slate-700"
                          >
                            {step.completed ? (
                              <CheckSquare className="h-4 w-4 shrink-0 text-emerald-400" />
                            ) : (
                              <Square className="h-4 w-4 shrink-0 text-slate-500" />
                            )}
                            <span
                              className={
                                step.completed ? 'text-slate-500 line-through' : 'text-slate-200'
                              }
                            >
                              {step.title}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="lg:col-span-4">
        <div className="rounded-2xl border border-slate-800 bg-[#0D1322] p-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-cyan-400" />
              <h3 className="font-display text-sm font-semibold uppercase tracking-wider text-slate-200">
                Recent Scan History
              </h3>
            </div>
            {scans.length > 0 && (
              <button
                type="button"
                onClick={handleClearScans}
                className="text-xs text-slate-400 hover:text-rose-300"
              >
                Clear
              </button>
            )}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Privacy-preserving audit log (masked emails &amp; SHA-1/NTLM prefixes only).
          </p>

          <div className="mt-4 space-y-2.5">
            {scans.length === 0 ? (
              <div className="rounded-xl border border-slate-800 bg-[#070B14] p-4 text-center text-xs text-slate-500">
                No scans recorded yet.
              </div>
            ) : (
              scans.map((scan) => (
                <div
                  key={scan._id}
                  className="rounded-xl border border-slate-800 bg-[#070B14] p-3 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate font-mono font-medium text-slate-200">
                      {scan.targetLabel}
                    </span>
                    <SeverityBadge severity={scan.severity} />
                  </div>
                  <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500">
                    <span className="uppercase">{scan.scanType} scan</span>
                    <span>
                      {scan.scanType === 'password'
                        ? `${scan.pwnedOccurrences.toLocaleString()} hits`
                        : `${scan.breachCount} breaches`}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
