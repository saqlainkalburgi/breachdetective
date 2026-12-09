import { useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  BookmarkPlus,
  CheckCircle2,
  Download,
  FileWarning,
  Globe,
  KeyRound,
  Loader2,
  Mail,
  Search,
  ShieldCheck,
} from 'lucide-react';
import type { EmailCheckResult } from '../types';
import { api } from '../utils/api';
import { stripHtml } from '../utils/crypto';
import { getRiskStrokeColor, SeverityBadge } from './SeverityBadge';

interface EmailScannerProps {
  onScanComplete: () => void;
  onWatchlistAdded: () => void;
}

const PRESET_EMAILS = ['test@example.com', 'admin@example.com'];

export function EmailScanner({ onScanComplete, onWatchlistAdded }: EmailScannerProps) {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [addingWatchlist, setAddingWatchlist] = useState(false);
  const [watchlistSaved, setWatchlistSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<EmailCheckResult | null>(null);

  const runScan = async (targetEmail: string) => {
    const clean = targetEmail.trim();
    if (!clean) return;
    setLoading(true);
    setError(null);
    setWatchlistSaved(false);
    try {
      const data = await api.checkEmail(clean);
      setResult(data);
      onScanComplete();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to check email breaches.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runScan(email);
  };

  const handleAddToWatchlist = async () => {
    if (!result) return;
    setAddingWatchlist(true);
    try {
      await api.addToWatchlist(result.email, 'Monitored Email');
      setWatchlistSaved(true);
      onWatchlistAdded();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save to watchlist.');
    } finally {
      setAddingWatchlist(false);
    }
  };

  const handleExportReport = () => {
    if (!result) return;
    const blob = new Blob([JSON.stringify(result, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `xposed-report-${result.email.replace(/[^a-z0-9]/gi, '_')}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const strokeOffset = result
    ? circumference - (result.riskScore / 100) * circumference
    : circumference;

  const maxYearCount = result?.yearwise?.length
    ? Math.max(...result.yearwise.map((y) => y.count))
    : 1;

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-800/90 bg-[#0D1322]/90 p-6 shadow-xl">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-xl font-semibold text-white">
                Real-Time Email Breach &amp; Analytics Scanner
              </h2>
              <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                FREE LIVE XPOSEDORNOT API
              </span>
            </div>
            <p className="mt-1 text-sm text-slate-400">
              Checks any email address live via{' '}
              <code className="text-cyan-300">api.xposedornot.com/v1/breach-analytics</code> — no
              API key needed.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {PRESET_EMAILS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => {
                  setEmail(preset);
                  runScan(preset);
                }}
                className="rounded-lg border border-slate-700/80 bg-slate-900/80 px-2.5 py-1 text-xs text-slate-300 transition hover:border-cyan-500/50 hover:text-cyan-300"
              >
                {preset}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Mail className="pointer-events-none absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-slate-500" />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter any email address to check (e.g. yourname@gmail.com)"
              className="w-full rounded-xl border border-slate-700 bg-[#070B14] py-3.5 pr-4 pl-12 text-sm text-white placeholder-slate-500 transition focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/20"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-cyan-500 px-6 py-3.5 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
            <span>{loading ? 'Scanning Live...' : 'Scan Exposure'}</span>
          </button>
        </form>

        {error && (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-sm text-rose-200">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
            <span>{error}</span>
          </div>
        )}
      </div>

      {result && (
        <div className="space-y-6">
          <div className="grid gap-4 rounded-2xl border border-slate-800 bg-[#0D1322] p-6 lg:grid-cols-12">
            <div className="flex items-center gap-5 lg:col-span-5">
              <div className="relative flex h-24 w-24 shrink-0 items-center justify-center">
                <svg className="h-24 w-24 -rotate-90" viewBox="0 0 96 96">
                  <circle
                    cx="48"
                    cy="48"
                    r={radius}
                    fill="none"
                    stroke="rgba(30,41,59,0.8)"
                    strokeWidth="8"
                  />
                  <circle
                    cx="48"
                    cy="48"
                    r={radius}
                    fill="none"
                    stroke={getRiskStrokeColor(result.severity)}
                    strokeWidth="8"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeOffset}
                    className="transition-all duration-700"
                  />
                </svg>
                <div className="absolute text-center">
                  <div className="font-display text-2xl font-bold text-white">{result.riskScore}</div>
                  <div className="text-[10px] uppercase tracking-wider text-slate-400">Risk</div>
                </div>
              </div>

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <SeverityBadge severity={result.severity} />
                  <span className="rounded border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] uppercase text-emerald-300">
                    XposedOrNot Live
                  </span>
                </div>
                <h3 className="mt-2 truncate font-display text-lg font-semibold text-white">
                  {result.email}
                </h3>
                <p className="mt-0.5 text-xs text-slate-400">
                  {result.breaches.length === 0
                    ? 'Clean — no known data breaches found for this address.'
                    : `Found in ${result.breaches.length} data breach${
                        result.breaches.length === 1 ? '' : 'es'
                      } and ${result.pastes.length} paste${result.pastes.length === 1 ? '' : 's'}.`}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 lg:col-span-4">
              <div className="rounded-xl border border-slate-800 bg-[#070B14] p-3.5">
                <div className="text-xs text-slate-400">Breaches</div>
                <div className="mt-1 font-display text-2xl font-bold text-white">
                  {result.breaches.length}
                </div>
              </div>
              <div className="rounded-xl border border-slate-800 bg-[#070B14] p-3.5">
                <div className="text-xs text-slate-400">Pastes</div>
                <div className="mt-1 font-display text-2xl font-bold text-white">
                  {result.pastes.length}
                </div>
              </div>
              <div className="rounded-xl border border-slate-800 bg-[#070B14] p-3.5">
                <div className="text-xs text-slate-400">Data Types</div>
                <div className="mt-1 font-display text-2xl font-bold text-white">
                  {result.exposedClasses.length}
                </div>
              </div>
            </div>

            <div className="flex flex-col justify-center gap-2 lg:col-span-3">
              <button
                type="button"
                onClick={handleAddToWatchlist}
                disabled={addingWatchlist || watchlistSaved}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-cyan-500/40 bg-cyan-500/15 px-4 py-2.5 text-xs font-semibold text-cyan-300 transition hover:bg-cyan-500/25 disabled:opacity-60"
              >
                {watchlistSaved ? (
                  <>
                    <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                    <span className="text-emerald-300">Saved to Watchlist</span>
                  </>
                ) : (
                  <>
                    <BookmarkPlus className="h-4 w-4" />
                    <span>{addingWatchlist ? 'Saving...' : 'Monitor in Watchlist'}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleExportReport}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-xs font-medium text-slate-300 transition hover:bg-slate-800"
              >
                <Download className="h-4 w-4" />
                <span>Export JSON Report</span>
              </button>
            </div>
          </div>

          {result.breaches.length === 0 && result.pastes.length === 0 ? (
            <div className="flex flex-col items-center rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-10 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-emerald-500/30 bg-emerald-500/15 text-emerald-400">
                <ShieldCheck className="h-7 w-7" />
              </div>
              <h3 className="mt-4 font-display text-xl font-semibold text-white">
                No Known Breaches Detected
              </h3>
              <p className="mt-2 max-w-md text-sm text-slate-400">
                This email address does not appear in any indexed XposedOrNot data breaches or
                public pastes.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {/* XposedOrNot Password Hash Quality & Yearwise Analytics */}
              {(result.passwordStrength || (result.yearwise && result.yearwise.length > 0)) && (
                <div className="grid gap-6 lg:grid-cols-12">
                  {result.passwordStrength && (
                    <div className="rounded-2xl border border-slate-800 bg-[#0D1322] p-5 lg:col-span-5">
                      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-300">
                        <KeyRound className="h-4 w-4 text-cyan-400" />
                        <span>Exposed Password Hash Strength</span>
                      </div>
                      <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
                        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3">
                          <div className="text-rose-300">Plain Text</div>
                          <div className="mt-1 font-display text-xl font-bold text-white">
                            {result.passwordStrength.PlainText}
                          </div>
                        </div>
                        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3">
                          <div className="text-amber-300">Easy to Crack</div>
                          <div className="mt-1 font-display text-xl font-bold text-white">
                            {result.passwordStrength.EasyToCrack}
                          </div>
                        </div>
                        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3">
                          <div className="text-emerald-300">Strong Hash</div>
                          <div className="mt-1 font-display text-xl font-bold text-white">
                            {result.passwordStrength.StrongHash}
                          </div>
                        </div>
                        <div className="rounded-xl border border-slate-700 bg-[#070B14] p-3">
                          <div className="text-slate-400">Unknown / N/A</div>
                          <div className="mt-1 font-display text-xl font-bold text-white">
                            {result.passwordStrength.Unknown}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {result.yearwise && result.yearwise.length > 0 && (
                    <div className="rounded-2xl border border-slate-800 bg-[#0D1322] p-5 lg:col-span-7">
                      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-300">
                        <BarChart3 className="h-4 w-4 text-cyan-400" />
                        <span>Breach Exposure by Year</span>
                      </div>
                      <div className="mt-4 flex h-32 items-end gap-1.5 overflow-x-auto pt-4">
                        {result.yearwise.map((point) => {
                          const heightPct = Math.max(12, Math.round((point.count / maxYearCount) * 100));
                          return (
                            <div
                              key={point.year}
                              className="flex min-w-[26px] flex-1 flex-col items-center gap-1"
                              title={`${point.year}: ${point.count} breaches`}
                            >
                              <span className="font-mono text-[10px] text-cyan-300">
                                {point.count}
                              </span>
                              <div
                                className="w-full rounded-t bg-gradient-to-t from-cyan-500/40 to-cyan-400"
                                style={{ height: `${heightPct}%` }}
                              />
                              <span className="font-mono text-[10px] text-slate-400">
                                {point.year.slice(-2)}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="grid gap-6 lg:grid-cols-12">
                <div className="space-y-4 lg:col-span-8">
                  <h3 className="font-display text-base font-semibold text-white">
                    Breach Timeline ({result.breaches.length})
                  </h3>

                  {result.breaches.map((breach) => (
                    <article
                      key={breach.Name}
                      className="rounded-2xl border border-slate-800 bg-[#0D1322] p-5 transition hover:border-slate-700"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-700 bg-slate-900 p-1.5">
                            {breach.LogoPath ? (
                              <img
                                src={breach.LogoPath}
                                alt={breach.Title}
                                className="h-full w-full object-contain"
                              />
                            ) : (
                              <Globe className="h-5 w-5 text-slate-400" />
                            )}
                          </div>
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <h4 className="font-display text-base font-semibold text-white">
                                {breach.Title}
                              </h4>
                              {breach.IsVerified && (
                                <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-300">
                                  Verified
                                </span>
                              )}
                              {breach.Industry && (
                                <span className="rounded-full border border-slate-700 bg-slate-800/80 px-2 py-0.5 text-[10px] text-slate-300">
                                  {breach.Industry}
                                </span>
                              )}
                              {breach.PasswordRisk && breach.PasswordRisk !== 'unknown' && (
                                <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 font-mono text-[10px] text-amber-300">
                                  {breach.PasswordRisk}
                                </span>
                              )}
                            </div>
                            <div className="mt-0.5 flex flex-wrap items-center gap-3 text-xs text-slate-400">
                              <span>{breach.Domain || 'Unlisted domain'}</span>
                              <span>•</span>
                              <span>Breached {breach.BreachDate}</span>
                              <span>•</span>
                              <span className="font-mono text-slate-300">
                                {breach.PwnCount.toLocaleString()} records
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>

                      <p className="mt-3 text-sm leading-relaxed text-slate-300">
                        {stripHtml(breach.Description)}
                      </p>

                      <div className="mt-4 flex flex-wrap gap-1.5">
                        {breach.DataClasses.map((dc) => {
                          const isCritical =
                            dc.toLowerCase().includes('password') ||
                            dc.toLowerCase().includes('credit') ||
                            dc.toLowerCase().includes('social') ||
                            dc.toLowerCase().includes('token');
                          return (
                            <span
                              key={dc}
                              className={`rounded-md border px-2 py-0.5 text-[11px] font-medium ${
                                isCritical
                                  ? 'border-rose-500/30 bg-rose-500/10 text-rose-300'
                                  : 'border-slate-700 bg-slate-800/80 text-slate-300'
                              }`}
                            >
                              {dc}
                            </span>
                          );
                        })}
                      </div>
                    </article>
                  ))}
                </div>

                <div className="space-y-4 lg:col-span-4">
                  <div className="rounded-2xl border border-slate-800 bg-[#0D1322] p-5">
                    <h3 className="font-display text-sm font-semibold uppercase tracking-wider text-slate-300">
                      Exposed Data Classes
                    </h3>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {result.exposedClasses.map((cls) => (
                        <span
                          key={cls}
                          className="rounded-lg border border-cyan-500/25 bg-cyan-500/10 px-2.5 py-1 text-xs font-medium text-cyan-200"
                        >
                          {cls}
                        </span>
                      ))}
                    </div>
                  </div>

                  {result.pastes.length > 0 && (
                    <div className="rounded-2xl border border-amber-500/30 bg-[#0D1322] p-5">
                      <div className="flex items-center gap-2">
                        <FileWarning className="h-4 w-4 text-amber-400" />
                        <h3 className="font-display text-sm font-semibold uppercase tracking-wider text-amber-300">
                          Public Pastes ({result.pastes.length})
                        </h3>
                      </div>
                      <div className="mt-3 space-y-2.5">
                        {result.pastes.map((paste) => (
                          <div
                            key={`${paste.Source}-${paste.Id}`}
                            className="rounded-xl border border-slate-800 bg-[#070B14] p-3 text-xs"
                          >
                            <div className="flex items-center justify-between font-medium text-white">
                              <span>{paste.Source}</span>
                              <span className="font-mono text-slate-400">#{paste.Id}</span>
                            </div>
                            <div className="mt-1 text-slate-400">
                              {paste.Title || 'Untitled paste'} •{' '}
                              {paste.EmailCount.toLocaleString()} emails
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="rounded-2xl border border-slate-800 bg-[#0D1322] p-5">
                    <h3 className="font-display text-sm font-semibold uppercase tracking-wider text-slate-300">
                      Recommended Actions
                    </h3>
                    <ul className="mt-3 space-y-2.5">
                      {result.recommendations.map((step) => (
                        <li
                          key={step.id}
                          className="flex items-start gap-2.5 rounded-xl border border-slate-800/80 bg-[#070B14] p-3 text-xs text-slate-300"
                        >
                          <span
                            className={`mt-1 h-2 w-2 shrink-0 rounded-full ${
                              step.priority === 'critical'
                                ? 'bg-rose-400'
                                : step.priority === 'high'
                                  ? 'bg-amber-400'
                                  : 'bg-cyan-400'
                            }`}
                          />
                          <span>{step.title}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
