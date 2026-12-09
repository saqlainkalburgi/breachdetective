import { useEffect, useState } from 'react';
import { Activity, Calendar, Database, Filter, Globe, Search, ShieldCheck, X } from 'lucide-react';
import type { BreachesCatalogResponse, BreachRecord, PulseItem, XonMetrics } from '../types';
import { api } from '../utils/api';
import { stripHtml } from '../utils/crypto';

export function BreachExplorer() {
  const [data, setData] = useState<BreachesCatalogResponse | null>(null);
  const [metrics, setMetrics] = useState<XonMetrics | null>(null);
  const [pulse, setPulse] = useState<PulseItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [dataClass, setDataClass] = useState('');
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [sortBy, setSortBy] = useState<'pwnCount' | 'date'>('pwnCount');
  const [selected, setSelected] = useState<BreachRecord | null>(null);

  useEffect(() => {
    api.getMetrics().then((res) => setMetrics(res.metrics)).catch(() => {});
    api.getPulse().then((res) => setPulse(res.items.slice(0, 4))).catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await api.getBreaches({ search, dataClass, verifiedOnly, sortBy });
        if (active) setData(res);
      } catch {
        // Keep previous data on transient error
      } finally {
        if (active) setLoading(false);
      }
    }, 200);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [search, dataClass, verifiedOnly, sortBy]);

  return (
    <div className="space-y-6">
      {/* XposedOrNot Global Metrics Banner */}
      {metrics && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-800 bg-[#0D1322] p-4">
            <div className="text-xs text-slate-400">Indexed Breaches</div>
            <div className="mt-1 font-display text-2xl font-bold text-white">
              {metrics.Breaches_Count.toLocaleString()}
            </div>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-[#0D1322] p-4">
            <div className="text-xs text-slate-400">Exposed Breach Records</div>
            <div className="mt-1 font-display text-2xl font-bold text-cyan-300">
              {(metrics.Breaches_Records / 1_000_000_000).toFixed(2)}B
            </div>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-[#0D1322] p-4">
            <div className="text-xs text-slate-400">Indexed Pastes</div>
            <div className="mt-1 font-display text-2xl font-bold text-white">
              {metrics.Pastes_Count}
            </div>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-[#0D1322] p-4">
            <div className="text-xs text-slate-400">Last Breach Added</div>
            <div className="mt-1 font-mono text-sm font-semibold text-emerald-300">
              {new Date(metrics.Last_Breach_Added).toLocaleDateString()}
            </div>
          </div>
        </div>
      )}

      {/* XposedOrNot Pulse Feed */}
      {pulse.length > 0 && (
        <div className="rounded-2xl border border-cyan-500/25 bg-[#0D1322] p-5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-cyan-300">
            <Activity className="h-4 w-4" />
            <span>XposedOrNot Live Breach Pulse (/v1/xon-pulse)</span>
          </div>
          <div className="mt-3 grid gap-3 md:grid-cols-2 lg:grid-cols-4">
            {pulse.map((item) => (
              <div
                key={`${item.title}-${item.date}`}
                className="rounded-xl border border-slate-800 bg-[#070B14] p-3.5 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate font-semibold text-white">{item.title}</span>
                  <span className="shrink-0 font-mono text-[10px] text-cyan-300">{item.date}</span>
                </div>
                <p className="mt-1.5 line-clamp-3 text-slate-400">{item.summary}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="rounded-2xl border border-slate-800 bg-[#0D1322] p-6">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <div className="flex items-center gap-2.5">
              <h2 className="font-display text-xl font-semibold text-white">
                Global Breach Intelligence Catalog
              </h2>
              {data && (
                <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[10px] uppercase text-emerald-300">
                  {data.source === 'xon-live'
                    ? 'XposedOrNot Live'
                    : data.source === 'mongodb-cache'
                      ? 'MongoDB Cache'
                      : 'Fallback'}
                </span>
              )}
            </div>
            <p className="mt-1 text-sm text-slate-400">
              {data
                ? `${data.totalCatalogCount.toLocaleString()} indexed breaches • ${(
                    data.totalPwnedRecords / 1_000_000_000
                  ).toFixed(2)}B total exposed records`
                : 'Loading XposedOrNot breach catalog...'}
            </p>
          </div>
        </div>

        <div className="mt-5 grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search site, breach, domain, or industry..."
              className="w-full rounded-xl border border-slate-700 bg-[#070B14] py-2.5 pr-3 pl-10 text-sm text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
            />
          </div>

          <div className="relative md:col-span-3">
            <Filter className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <select
              value={dataClass}
              onChange={(e) => setDataClass(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-[#070B14] py-2.5 pr-3 pl-10 text-sm text-slate-200 focus:border-cyan-500 focus:outline-none"
            >
              <option value="">All Data Classes</option>
              {(data?.dataClasses || []).map((dc) => (
                <option key={dc} value={dc}>
                  {dc}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'pwnCount' | 'date')}
              className="w-full rounded-xl border border-slate-700 bg-[#070B14] px-3 py-2.5 text-sm text-slate-200 focus:border-cyan-500 focus:outline-none"
            >
              <option value="pwnCount">Largest Impact</option>
              <option value="date">Most Recent</option>
            </select>
          </div>

          <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-700 bg-[#070B14] px-3 py-2.5 text-xs font-medium text-slate-300 md:col-span-2">
            <input
              type="checkbox"
              checked={verifiedOnly}
              onChange={(e) => setVerifiedOnly(e.target.checked)}
              className="accent-cyan-400"
            />
            <span>Verified Only</span>
          </label>
        </div>
      </div>

      {loading && !data ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className="h-44 animate-pulse rounded-2xl border border-slate-800 bg-[#0D1322]"
            />
          ))}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {(data?.breaches || []).map((breach) => (
            <button
              key={breach.Name}
              type="button"
              onClick={() => setSelected(breach)}
              className="group flex flex-col justify-between rounded-2xl border border-slate-800 bg-[#0D1322] p-5 text-left transition hover:border-cyan-500/40 hover:bg-[#11192D]"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-700 bg-slate-900 p-1.5">
                      {breach.LogoPath ? (
                        <img
                          src={breach.LogoPath}
                          alt={breach.Title}
                          className="h-full w-full object-contain"
                        />
                      ) : (
                        <Globe className="h-4 w-4 text-slate-400" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <h3 className="truncate font-display text-base font-semibold text-white group-hover:text-cyan-300">
                        {breach.Title}
                      </h3>
                      <p className="truncate text-xs text-slate-400">
                        {breach.Domain || breach.Industry || 'Unlisted domain'}
                      </p>
                    </div>
                  </div>
                  {breach.IsVerified && (
                    <span title="Verified Breach" className="shrink-0">
                      <ShieldCheck className="h-4 w-4 text-emerald-400" />
                    </span>
                  )}
                </div>

                <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-slate-400">
                  {stripHtml(breach.Description)}
                </p>
              </div>

              <div className="mt-4 border-t border-slate-800/80 pt-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1 text-slate-400">
                    <Calendar className="h-3.5 w-3.5" />
                    {breach.BreachDate}
                  </span>
                  <span className="flex items-center gap-1 font-mono font-semibold text-cyan-300">
                    <Database className="h-3.5 w-3.5" />
                    {breach.PwnCount.toLocaleString()}
                  </span>
                </div>
              </div>
            </button>
          ))}
        </div>
      )}

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-800 bg-[#0D1322] p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-xl border border-slate-700 bg-slate-900 p-2">
                  {selected.LogoPath ? (
                    <img
                      src={selected.LogoPath}
                      alt={selected.Title}
                      className="h-full w-full object-contain"
                    />
                  ) : (
                    <Globe className="h-5 w-5 text-slate-400" />
                  )}
                </div>
                <div>
                  <h3 className="font-display text-xl font-bold text-white">{selected.Title}</h3>
                  <p className="text-xs text-slate-400">
                    {selected.Domain || 'No domain'} • {selected.Industry || 'General'} • Breached{' '}
                    {selected.BreachDate}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-slate-800 bg-[#070B14] p-3">
                <div className="text-[11px] text-slate-400">Exposed Records</div>
                <div className="mt-1 font-mono text-base font-bold text-cyan-300">
                  {selected.PwnCount.toLocaleString()}
                </div>
              </div>
              <div className="rounded-xl border border-slate-800 bg-[#070B14] p-3">
                <div className="text-[11px] text-slate-400">Password Risk</div>
                <div className="mt-1 font-mono text-sm font-semibold text-white">
                  {selected.PasswordRisk || 'unknown'}
                </div>
              </div>
              <div className="rounded-xl border border-slate-800 bg-[#070B14] p-3">
                <div className="text-[11px] text-slate-400">Verification</div>
                <div className="mt-1 text-sm font-semibold text-white">
                  {selected.IsVerified ? 'Verified' : 'Unverified'}
                </div>
              </div>
            </div>

            <p className="mt-5 text-sm leading-relaxed text-slate-300">
              {stripHtml(selected.Description)}
            </p>

            <div className="mt-5">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Compromised Data Classes
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {selected.DataClasses.map((dc) => (
                  <span
                    key={dc}
                    className="rounded-lg border border-cyan-500/25 bg-cyan-500/10 px-2.5 py-1 text-xs font-medium text-cyan-200"
                  >
                    {dc}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
