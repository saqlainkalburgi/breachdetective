import { useState } from 'react';
import { AlertTriangle, Globe, Loader2, Search, ShieldCheck } from 'lucide-react';
import type { DomainCheckResult } from '../types';
import { api } from '../utils/api';
import { stripHtml } from '../utils/crypto';
import { getRiskStrokeColor, SeverityBadge } from './SeverityBadge';

const PRESET_DOMAINS = ['adobe.com', 'canva.com', 'linkedin.com', 'doordash.com', 'dropbox.com'];

export function DomainScanner({ onScanComplete }: { onScanComplete: () => void }) {
  const [domain, setDomain] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<DomainCheckResult | null>(null);

  const runDomainCheck = async (target: string) => {
    const clean = target.trim();
    if (!clean) return;
    setLoading(true);
    setError(null);
    try {
      const data = await api.checkDomain(clean);
      setResult(data);
      onScanComplete();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to query XposedOrNot domain breaches.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runDomainCheck(domain);
  };

  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const strokeOffset = result
    ? circumference - (result.riskScore / 100) * circumference
    : circumference;

  const totalImpacted = result
    ? result.breaches.reduce((sum, b) => sum + (b.PwnCount || 0), 0)
    : 0;

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-800/90 bg-[#0D1322]/90 p-6 shadow-xl">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-xl font-semibold text-white">
                Website &amp; Domain Breach Lookup
              </h2>
              <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                FREE LIVE XPOSEDORNOT API
              </span>
            </div>
            <p className="mt-1 text-sm text-slate-400">
              Query <code className="text-cyan-300">api.xposedornot.com/v1/breaches?domain=...</code>{' '}
              without an API key to check if any website or service has been breached.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {PRESET_DOMAINS.map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => {
                  setDomain(d);
                  runDomainCheck(d);
                }}
                className="rounded-lg border border-slate-700/80 bg-slate-900/80 px-2.5 py-1 text-xs text-slate-300 transition hover:border-cyan-500/50 hover:text-cyan-300"
              >
                {d}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Globe className="pointer-events-none absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              required
              value={domain}
              onChange={(e) => setDomain(e.target.value)}
              placeholder="Enter website domain (e.g. adobe.com, canva.com, dropbox.com)"
              className="w-full rounded-xl border border-slate-700 bg-[#070B14] py-3.5 pr-4 pl-12 text-sm text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/20"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-cyan-500 px-6 py-3.5 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
            <span>{loading ? 'Checking Domain...' : 'Check Website'}</span>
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
            <div className="flex items-center gap-5 lg:col-span-6">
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
                  />
                </svg>
                <div className="absolute text-center">
                  <div className="font-display text-2xl font-bold text-white">{result.riskScore}</div>
                  <div className="text-[10px] uppercase tracking-wider text-slate-400">Risk</div>
                </div>
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <SeverityBadge severity={result.severity} />
                  <span className="rounded border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] uppercase text-emerald-300">
                    XposedOrNot Live
                  </span>
                </div>
                <h3 className="mt-2 font-display text-xl font-bold text-white">{result.domain}</h3>
                <p className="mt-0.5 text-xs text-slate-400">
                  {result.breaches.length === 0
                    ? 'No indexed data breaches found for this domain.'
                    : `${result.breaches.length} recorded incident(s) affecting ${totalImpacted.toLocaleString()} records.`}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 lg:col-span-6">
              <div className="rounded-xl border border-slate-800 bg-[#070B14] p-3.5">
                <div className="text-xs text-slate-400">Incidents</div>
                <div className="mt-1 font-display text-2xl font-bold text-white">
                  {result.breaches.length}
                </div>
              </div>
              <div className="rounded-xl border border-slate-800 bg-[#070B14] p-3.5">
                <div className="text-xs text-slate-400">Records</div>
                <div className="mt-1 font-display text-xl font-bold text-cyan-300">
                  {totalImpacted.toLocaleString()}
                </div>
              </div>
              <div className="rounded-xl border border-slate-800 bg-[#070B14] p-3.5">
                <div className="text-xs text-slate-400">Data Types</div>
                <div className="mt-1 font-display text-2xl font-bold text-white">
                  {result.exposedClasses.length}
                </div>
              </div>
            </div>
          </div>

          {result.breaches.length === 0 ? (
            <div className="flex flex-col items-center rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-10 text-center">
              <ShieldCheck className="h-10 w-10 text-emerald-400" />
              <h3 className="mt-3 font-display text-lg font-semibold text-white">
                No Breaches Recorded on {result.domain}
              </h3>
              <p className="mt-1 max-w-md text-sm text-slate-400">
                XposedOrNot has no indexed public breaches matching this domain.
              </p>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {result.breaches.map((breach) => (
                <article
                  key={breach.Name}
                  className="rounded-2xl border border-slate-800 bg-[#0D1322] p-5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h4 className="font-display text-base font-semibold text-white">
                        {breach.Title}
                      </h4>
                      <div className="mt-0.5 text-xs text-slate-400">
                        Breached {breach.BreachDate} •{' '}
                        <span className="font-mono text-cyan-300">
                          {breach.PwnCount.toLocaleString()} records
                        </span>
                      </div>
                    </div>
                    {breach.IsVerified && (
                      <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-300">
                        Verified
                      </span>
                    )}
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-slate-300">
                    {stripHtml(breach.Description)}
                  </p>
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {breach.DataClasses.map((dc) => (
                      <span
                        key={dc}
                        className="rounded-md border border-slate-700 bg-slate-800/80 px-2 py-0.5 text-[11px] text-slate-300"
                      >
                        {dc}
                      </span>
                    ))}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
