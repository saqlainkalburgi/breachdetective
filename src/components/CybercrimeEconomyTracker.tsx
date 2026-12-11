import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  BookOpen,
  Calculator,
  ExternalLink,
  Filter,
  Globe2,
  Info,
  Loader2,
  RefreshCw,
  ShieldAlert,
  TrendingUp,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type {
  DataClassification,
  EconomyCalculationResult,
  EconomyOverview,
} from '../types';
import { api } from '../utils/api';
import { WorldThreatMap } from './WorldThreatMap';

const CLASSIFICATION_STYLES: Record<DataClassification, { label: string; cls: string }> = {
  actual: {
    label: 'ACTUAL REPORTED',
    cls: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
  },
  estimated: {
    label: 'ESTIMATED',
    cls: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
  },
  projected: {
    label: 'PROJECTED',
    cls: 'border-purple-500/30 bg-purple-500/10 text-purple-300',
  },
  mixed: {
    label: 'REPORTED + ESTIMATED',
    cls: 'border-cyan-500/30 bg-cyan-500/10 text-cyan-300',
  },
};

export function CybercrimeEconomyTracker() {
  const [data, setData] = useState<EconomyOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Interactive Filters
  const [yearFilter, setYearFilter] = useState<string>('all');
  const [countryFilter, setCountryFilter] = useState<string>('USA');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [sourceFilter, setSourceFilter] = useState<string>('all');

  // Economic Impact Calculator state
  const [calcCategoryId, setCalcCategoryId] = useState<string>('bec');
  const [calcStartYear, setCalcStartYear] = useState<number>(2022);
  const [calcEndYear, setCalcEndYear] = useState<number>(2024);
  const [calcResult, setCalcResult] = useState<EconomyCalculationResult | null>(null);
  const [calcLoading, setCalcLoading] = useState(false);
  const [calcError, setCalcError] = useState<string | null>(null);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const overview = await api.getEconomyOverview();
      setData(overview);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load Cybercrime Economy Tracker data.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const runCalculation = useCallback(async (catId: string, start: number, end: number) => {
    setCalcLoading(true);
    setCalcError(null);
    try {
      const res = await api.calculateEconomyImpact({
        categoryId: catId,
        startYear: start,
        endYear: end,
      });
      setCalcResult(res);
    } catch (err) {
      setCalcError(err instanceof Error ? err.message : 'Calculation failed.');
      setCalcResult(null);
    } finally {
      setCalcLoading(false);
    }
  }, []);

  useEffect(() => {
    if (data) {
      runCalculation(calcCategoryId, calcStartYear, calcEndYear);
    }
  }, [data, calcCategoryId, calcStartYear, calcEndYear, runCalculation]);

  const filteredAnnualTrends = useMemo(() => {
    if (!data) return [];
    let rows = data.annualTrends;
    if (yearFilter !== 'all') {
      rows = rows.filter((r) => String(r.year) === yearFilter);
    }
    return rows;
  }, [data, yearFilter]);

  const filteredCategories = useMemo(() => {
    if (!data) return [];
    return data.categories.filter((cat) => {
      if (categoryFilter !== 'all' && cat.id !== categoryFilter) return false;
      if (sourceFilter !== 'all' && cat.sourceId !== sourceFilter) return false;
      return true;
    });
  }, [data, categoryFilter, sourceFilter]);

  // Build category comparison bar chart for selected year (defaults to 2024)
  const categoryBarData = useMemo(() => {
    const targetYear = yearFilter === 'all' ? 2024 : Number(yearFilter);
    return filteredCategories.map((cat) => {
      const rec = cat.records.find((r) => r.year === targetYear);
      return {
        name: cat.name,
        lossMillions: rec?.lossMillions ?? null,
        complaints: rec?.complaints ?? null,
        year: targetYear,
      };
    });
  }, [filteredCategories, yearFilter]);

  // Build multi-category historical line chart (2022-2024)
  const categoryTrendLines = useMemo(() => {
    if (!data) return [];
    const years = [2022, 2023, 2024].filter(
      (y) => yearFilter === 'all' || y === Number(yearFilter)
    );
    return years.map((yr) => {
      const row: Record<string, number | string | null> = { year: String(yr) };
      for (const cat of data.categories) {
        const rec = cat.records.find((r) => r.year === yr);
        row[cat.id] = rec?.lossMillions ?? null;
      }
      return row;
    });
  }, [data, yearFilter]);

  if (loading && !data) {
    return (
      <div className="flex min-h-[420px] flex-col items-center justify-center rounded-2xl border border-slate-800 bg-[#0D1322] p-12 text-slate-300">
        <Loader2 className="h-8 w-8 animate-spin text-cyan-400" />
        <p className="mt-3 text-sm">
          Loading Cybercrime Economy Tracker &amp; fetching live public feeds...
        </p>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-8 text-center">
        <AlertTriangle className="mx-auto h-8 w-8 text-rose-400" />
        <h3 className="mt-3 font-display text-lg font-semibold text-white">
          Unable to Load Cybercrime Economy Data
        </h3>
        <p className="mt-1 text-sm text-rose-200">{error}</p>
        <button
          type="button"
          onClick={loadOverview}
          className="mt-4 inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-400"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Retry
        </button>
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="space-y-8">
      {/* Section 2: Dashboard Header */}
      <section className="rounded-2xl border border-slate-800/90 bg-gradient-to-br from-[#0D1426] via-[#0B1120] to-[#070B14] p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 text-xs font-medium text-cyan-300">
              <TrendingUp className="h-3.5 w-3.5" />
              <span>Security Intelligence • Verified Economic Telemetry</span>
            </div>
            <h1 className="mt-3 font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Cybercrime Economy Tracker
            </h1>
            <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-slate-400">
              Explore the global economic impact of cybercrime through reported statistics,
              historical trends, and cybersecurity intelligence.
            </p>
          </div>

          <button
            type="button"
            onClick={loadOverview}
            disabled={loading}
            className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-xs font-medium text-slate-200 transition hover:border-cyan-500/40 hover:text-cyan-300 disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh Live Feeds</span>
          </button>
        </div>
      </section>

      {/* Section 2: 6 Main Statistic Cards */}
      <section aria-label="Primary Economic Statistics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {data.kpis.map((kpi) => {
          const badge = CLASSIFICATION_STYLES[kpi.classification];
          return (
            <article
              key={kpi.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-[#0D1322] p-5 transition hover:border-cyan-500/35"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    {kpi.title}
                  </h2>
                  <span
                    className={`shrink-0 rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold ${badge.cls}`}
                  >
                    {badge.label}
                  </span>
                </div>

                <div className="mt-3 flex items-baseline gap-2">
                  <span className="font-mono text-3xl font-bold tracking-tight text-white">
                    {kpi.valueDisplay}
                  </span>
                  <span className="font-mono text-xs text-cyan-300">{kpi.currency}</span>
                </div>

                <p className="mt-3 text-xs leading-relaxed text-slate-300">{kpi.explanation}</p>
              </div>

              <div className="mt-4 space-y-1 border-t border-slate-800/80 pt-3 text-[11px] text-slate-400">
                <div className="flex justify-between gap-2">
                  <span>Reporting Period:</span>
                  <span className="font-mono text-slate-200">{kpi.reportingYear}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span>Data Source:</span>
                  <span className="truncate text-right text-cyan-300">{kpi.source}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span>Last Updated:</span>
                  <span className="font-mono text-slate-300">{kpi.lastUpdated}</span>
                </div>
              </div>
            </article>
          );
        })}
      </section>

      {/* Section 3: Global Cybercrime Economy Comparison */}
      <section className="rounded-2xl border border-slate-800 bg-[#0D1322] p-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-display text-xl font-semibold text-white">
              Global Cybercrime Economy Comparison (USD Trillions)
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Compares World Bank nominal GDP of major economies against macro estimated global
              cybercrime damage ({data.gdpSource === 'world-bank-live' ? 'World Bank Live API' : 'World Bank Cached/Verified'}).
            </p>
          </div>
          <span className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 font-mono text-[11px] text-amber-200">
            GDP ≠ Money Owned or Earned by Attackers
          </span>
        </div>

        <div className="mt-3 flex items-start gap-2 rounded-xl border border-slate-800 bg-[#070B14] px-4 py-3 text-xs text-slate-300">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
          <span>
            <strong>Methodology Distinction:</strong> National GDP measures annual legitimate
            economic output. Estimated cybercrime damage ($9.22T in 2024) aggregates projected
            business disruption, recovery expenses, IP theft, and direct losses — it is{' '}
            <strong>not</strong> confirmed cash revenue earned by cybercriminals.
          </span>
        </div>

        <div className="mt-6 h-80 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data.gdpComparison}
              margin={{ top: 10, right: 20, left: 0, bottom: 20 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(51,65,85,0.45)" />
              <XAxis
                dataKey="label"
                stroke="#94a3b8"
                tick={{ fontSize: 11 }}
                interval={0}
                angle={-12}
                textAnchor="end"
                height={55}
              />
              <YAxis
                stroke="#94a3b8"
                tick={{ fontSize: 11 }}
                tickFormatter={(v) => `$${v}T`}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#070B14',
                  borderColor: '#1e293b',
                  borderRadius: '12px',
                  fontSize: '12px',
                }}
                formatter={(value: unknown, _name: unknown, item: { payload?: { kind?: string; year?: string } }) => [
                  `$${Number(value).toFixed(2)} Trillion USD`,
                  `${item?.payload?.kind || ''} (${item?.payload?.year || ''})`,
                ]}
              />
              <Bar dataKey="valueTrillions" radius={[8, 8, 0, 0]}>
                {data.gdpComparison.map((entry) => (
                  <Cell
                    key={entry.code}
                    fill={entry.code === 'CYBER_EST' ? '#f59e0b' : '#22d3ee'}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Section 6: Filters + Historical Analytics & Section 4: Cybercrime Categories */}
      <section className="space-y-6 rounded-2xl border border-slate-800 bg-[#0D1322] p-6">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <h2 className="font-display text-xl font-semibold text-white">
              Historical Analytics &amp; Cybercrime Categories
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Filter verified multi-year trends across all 8 cybercrime categories. Missing source
              breakdowns are explicitly marked &ldquo;Data unavailable&rdquo;.
            </p>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-cyan-300">
            <Filter className="h-3.5 w-3.5" />
            <span>Interactive Dataset Filters</span>
          </div>
        </div>

        {/* Filter Controls */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="block text-[11px] font-medium uppercase tracking-wider text-slate-400">
              Reporting Year
            </label>
            <select
              value={yearFilter}
              onChange={(e) => setYearFilter(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-700 bg-[#070B14] px-3 py-2 text-xs text-white focus:border-cyan-500 focus:outline-none"
            >
              <option value="all">All Years (2020–2024)</option>
              <option value="2024">2024</option>
              <option value="2023">2023</option>
              <option value="2022">2022</option>
              <option value="2021">2021</option>
              <option value="2020">2020</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-medium uppercase tracking-wider text-slate-400">
              Country Focus
            </label>
            <select
              value={countryFilter}
              onChange={(e) => setCountryFilter(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-700 bg-[#070B14] px-3 py-2 text-xs text-white focus:border-cyan-500 focus:outline-none"
            >
              {data.countries.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.name} ({c.code})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-medium uppercase tracking-wider text-slate-400">
              Cybercrime Category
            </label>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-700 bg-[#070B14] px-3 py-2 text-xs text-white focus:border-cyan-500 focus:outline-none"
            >
              <option value="all">All 8 Categories</option>
              {data.categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-medium uppercase tracking-wider text-slate-400">
              Data Source
            </label>
            <select
              value={sourceFilter}
              onChange={(e) => setSourceFilter(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-700 bg-[#070B14] px-3 py-2 text-xs text-white focus:border-cyan-500 focus:outline-none"
            >
              <option value="all">All Verified Sources</option>
              <option value="fbi-ic3">FBI IC3 Reports</option>
              <option value="ftc-sentinel">FTC Consumer Sentinel</option>
              <option value="ibm-codb">IBM Cost of a Data Breach</option>
              <option value="cisa-kev">CISA KEV / NIST NVD</option>
            </select>
          </div>
        </div>

        {/* Charts Row 1: Annual IC3 Losses + IBM Data Breach Trend */}
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-800 bg-[#070B14] p-4">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-display text-sm font-semibold text-white">
                Reported Cybercrime Losses by Year (FBI IC3, USD Billions)
              </h3>
              <span className="rounded border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] text-emerald-300">
                ACTUAL FILINGS
              </span>
            </div>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={filteredAnnualTrends}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(51,65,85,0.4)" />
                  <XAxis dataKey="year" stroke="#94a3b8" tick={{ fontSize: 11 }} />
                  <YAxis stroke="#94a3b8" tick={{ fontSize: 11 }} tickFormatter={(v) => `$${v}B`} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0D1322',
                      borderColor: '#1e293b',
                      borderRadius: '10px',
                      fontSize: '12px',
                    }}
                    formatter={(v: unknown) => [`$${v}B USD`, 'Reported Losses (IC3)']}
                  />
                  <Area
                    type="monotone"
                    dataKey="ic3ReportedLossBillions"
                    stroke="#22d3ee"
                    fill="rgba(34,211,238,0.22)"
                    strokeWidth={2.5}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-[#070B14] p-4">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-display text-sm font-semibold text-white">
                Average Data Breach Cost Trend (IBM, USD Millions)
              </h3>
              <span className="rounded border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 font-mono text-[10px] text-amber-300">
                SURVEY ESTIMATE
              </span>
            </div>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={filteredAnnualTrends}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(51,65,85,0.4)" />
                  <XAxis dataKey="year" stroke="#94a3b8" tick={{ fontSize: 11 }} />
                  <YAxis
                    stroke="#94a3b8"
                    domain={[3.5, 5.2]}
                    tick={{ fontSize: 11 }}
                    tickFormatter={(v) => `$${v}M`}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0D1322',
                      borderColor: '#1e293b',
                      borderRadius: '10px',
                      fontSize: '12px',
                    }}
                    formatter={(v: unknown) => [`$${v}M USD`, 'IBM Avg Breach Cost']}
                  />
                  <Line
                    type="monotone"
                    dataKey="ibmAvgBreachMillions"
                    stroke="#38bdf8"
                    strokeWidth={2.5}
                    dot={{ r: 4, fill: '#38bdf8' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Charts Row 2: Category Losses Bar + Multi-Category Historical Lines */}
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-800 bg-[#070B14] p-4">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-display text-sm font-semibold text-white">
                Reported Losses by Category ({yearFilter === 'all' ? '2024' : yearFilter}, USD Millions)
              </h3>
            </div>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={categoryBarData.filter((d) => d.lossMillions !== null)}
                  margin={{ top: 8, right: 16, left: 0, bottom: 28 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(51,65,85,0.4)" />
                  <XAxis
                    dataKey="name"
                    stroke="#94a3b8"
                    tick={{ fontSize: 10 }}
                    interval={0}
                    angle={-15}
                    textAnchor="end"
                    height={60}
                  />
                  <YAxis stroke="#94a3b8" tick={{ fontSize: 11 }} tickFormatter={(v) => `$${v}M`} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0D1322',
                      borderColor: '#1e293b',
                      borderRadius: '10px',
                      fontSize: '12px',
                    }}
                    formatter={(v: unknown) => [`$${Number(v).toLocaleString()}M USD`, 'Reported Loss']}
                  />
                  <Bar dataKey="lossMillions" fill="#38bdf8" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-[#070B14] p-4">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-display text-sm font-semibold text-white">
                Ransomware, BEC &amp; Financial Fraud Trends (2022–2024, USD Millions)
              </h3>
            </div>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={categoryTrendLines}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(51,65,85,0.4)" />
                  <XAxis dataKey="year" stroke="#94a3b8" tick={{ fontSize: 11 }} />
                  <YAxis stroke="#94a3b8" tick={{ fontSize: 11 }} tickFormatter={(v) => `$${v}M`} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0D1322',
                      borderColor: '#1e293b',
                      borderRadius: '10px',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Line
                    type="monotone"
                    dataKey="financial-fraud"
                    name="Financial Fraud"
                    stroke="#22d3ee"
                    strokeWidth={2.5}
                    connectNulls={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="bec"
                    name="BEC"
                    stroke="#f59e0b"
                    strokeWidth={2.5}
                    connectNulls={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="ransomware"
                    name="Ransomware (Direct)"
                    stroke="#f43f5e"
                    strokeWidth={2.5}
                    connectNulls={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Category Cards Grid (All 8 Categories — Explicitly renders "Data unavailable" when null) */}
        <div>
          <h3 className="mb-3 font-display text-sm font-semibold uppercase tracking-wider text-slate-300">
            Category Breakdown (All 8 Tracked Vectors)
          </h3>
          {filteredCategories.length === 0 ? (
            <div className="rounded-xl border border-slate-800 bg-[#070B14] p-6 text-center text-xs text-slate-400">
              No categories match the current filter combination.
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {filteredCategories.map((cat) => (
                <div
                  key={cat.id}
                  className="flex flex-col justify-between rounded-xl border border-slate-800 bg-[#070B14] p-4"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="font-display text-sm font-bold text-white">{cat.name}</h4>
                      <span
                        className={`rounded border px-1.5 py-0.5 font-mono text-[9px] ${
                          CLASSIFICATION_STYLES[cat.dataType].cls
                        }`}
                      >
                        {cat.dataType.toUpperCase()}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-400">{cat.note}</p>

                    <div className="mt-3 space-y-1.5 font-mono text-[11px]">
                      {cat.records
                        .filter((r) => yearFilter === 'all' || String(r.year) === yearFilter)
                        .map((r) => (
                          <div
                            key={r.year}
                            className="flex items-center justify-between rounded border border-slate-800/80 bg-[#0D1322] px-2.5 py-1.5"
                          >
                            <span className="text-slate-400">{r.year}</span>
                            <span className="text-right">
                              <span
                                className={
                                  r.lossMillions !== null ? 'text-cyan-300' : 'text-slate-500'
                                }
                              >
                                {r.lossMillions !== null
                                  ? `$${r.lossMillions.toLocaleString()}M`
                                  : 'Data unavailable'}
                              </span>
                              {r.complaints !== null && (
                                <span className="ml-2 text-[10px] text-slate-400">
                                  ({r.complaints.toLocaleString()} reports)
                                </span>
                              )}
                            </span>
                          </div>
                        ))}
                    </div>
                  </div>
                  <div className="mt-3 border-t border-slate-800/70 pt-2 text-[10px] text-slate-500">
                    Source: {cat.source}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Section 5 & 7: Global Threat Intelligence World Map + Live CISA/NVD/Optional Feeds */}
      <section className="space-y-6 rounded-2xl border border-slate-800 bg-[#0D1322] p-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-display text-xl font-semibold text-white">
              Global Threat Intelligence &amp; Live Vulnerability Feeds
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Combines international FBI IC3 victim reporting with live public CISA KEV and NIST NVD
              APIs cached in MongoDB.
            </p>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-emerald-300">
            <Globe2 className="h-4 w-4" />
            <span>Cached 30m in MongoDB</span>
          </div>
        </div>

        <WorldThreatMap
          countries={data.countries}
          selectedCountryCode={countryFilter}
          onSelectCountry={setCountryFilter}
        />

        {/* Live Feeds Cards */}
        <div className="grid gap-4 lg:grid-cols-3">
          <div className="rounded-xl border border-slate-800 bg-[#070B14] p-4">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-white">
                <ShieldAlert className="h-4 w-4 text-rose-400" />
                CISA KEV Catalog (Live)
              </span>
              <span className="rounded border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] text-emerald-300">
                {data.liveFeeds.cisaKev.status.toUpperCase()}
              </span>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <div className="rounded-lg border border-slate-800 bg-[#0D1322] p-2.5">
                <div className="text-[10px] text-slate-400">Total Exploited CVEs</div>
                <div className="mt-0.5 font-mono text-lg font-bold text-white">
                  {data.liveFeeds.cisaKev.totalKevCount !== null
                    ? data.liveFeeds.cisaKev.totalKevCount.toLocaleString()
                    : 'Data unavailable'}
                </div>
              </div>
              <div className="rounded-lg border border-slate-800 bg-[#0D1322] p-2.5">
                <div className="text-[10px] text-slate-400">Ransomware-Linked</div>
                <div className="mt-0.5 font-mono text-lg font-bold text-rose-300">
                  {data.liveFeeds.cisaKev.ransomwareKnownCount !== null
                    ? data.liveFeeds.cisaKev.ransomwareKnownCount.toLocaleString()
                    : 'Data unavailable'}
                </div>
              </div>
            </div>
            {data.liveFeeds.cisaKev.recent.length > 0 && (
              <div className="mt-3 space-y-1.5">
                {data.liveFeeds.cisaKev.recent.slice(0, 3).map((v) => (
                  <div
                    key={v.cveID}
                    className="flex items-center justify-between rounded border border-slate-800/70 px-2.5 py-1.5 text-[11px]"
                  >
                    <span className="font-mono text-cyan-300">{v.cveID}</span>
                    <span className="truncate pl-2 text-slate-400">{v.vendorProject}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-xl border border-slate-800 bg-[#070B14] p-4">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-white">
                <BarChart3 className="h-4 w-4 text-cyan-400" />
                NIST NVD CVE 2.0 (Live)
              </span>
              <span className="rounded border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] text-emerald-300">
                {data.liveFeeds.nvd.status.toUpperCase()}
              </span>
            </div>
            <div className="mt-3 rounded-lg border border-slate-800 bg-[#0D1322] p-3">
              <div className="text-[11px] text-slate-400">Total Indexed NVD Vulnerabilities</div>
              <div className="mt-1 font-mono text-2xl font-bold text-cyan-300">
                {data.liveFeeds.nvd.totalResults !== null
                  ? data.liveFeeds.nvd.totalResults.toLocaleString()
                  : 'Data unavailable'}
              </div>
            </div>
            <p className="mt-3 text-[11px] text-slate-400">
              Public NVD 2.0 API is queried server-side and cached. Add optional{' '}
              <code className="text-cyan-300">NVD_API_KEY</code> in <code>.env</code> for higher
              rate limits.
            </p>
          </div>

          <div className="rounded-xl border border-slate-800 bg-[#070B14] p-4">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
              <Activity className="h-4 w-4 text-amber-400" />
              Optional Keyed Threat Feeds
            </div>
            <p className="mt-1 text-[11px] text-slate-400">
              Configure free registration keys in backend <code>.env</code> to enable these feeds:
            </p>
            <div className="mt-3 space-y-2 text-xs">
              <div className="flex items-center justify-between rounded-lg border border-slate-800 bg-[#0D1322] px-3 py-2">
                <span className="text-slate-200">abuse.ch URLhaus</span>
                <span className="font-mono text-[10px] text-slate-400">
                  {data.liveFeeds.optionalFeeds.urlhaus.configured
                    ? `${data.liveFeeds.optionalFeeds.urlhaus.status} (${data.liveFeeds.optionalFeeds.urlhaus.recentCount ?? 0})`
                    : 'URLHAUS_AUTH_KEY unset'}
                </span>
              </div>
              <div className="flex items-center justify-between rounded-lg border border-slate-800 bg-[#0D1322] px-3 py-2">
                <span className="text-slate-200">AlienVault OTX</span>
                <span className="font-mono text-[10px] text-slate-400">
                  {data.liveFeeds.optionalFeeds.otx.configured
                    ? data.liveFeeds.optionalFeeds.otx.status
                    : 'OTX_API_KEY unset'}
                </span>
              </div>
              <div className="flex items-center justify-between rounded-lg border border-slate-800 bg-[#0D1322] px-3 py-2">
                <span className="text-slate-200">Cloudflare Radar</span>
                <span className="font-mono text-[10px] text-slate-400">
                  {data.liveFeeds.optionalFeeds.cloudflareRadar.configured
                    ? data.liveFeeds.optionalFeeds.cloudflareRadar.status
                    : 'CLOUDFLARE_RADAR_TOKEN unset'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 8: Interactive Economic Impact Calculator */}
      <section className="rounded-2xl border border-slate-800 bg-[#0D1322] p-6">
        <div className="flex items-center gap-2.5">
          <Calculator className="h-5 w-5 text-cyan-400" />
          <h2 className="font-display text-xl font-semibold text-white">
            Economic Impact Calculator
          </h2>
        </div>
        <p className="mt-1 text-xs text-slate-400">
          Compare verified reported losses across two reporting years using real source data.
          Historical reported losses measure filed victim claims, whereas projected damage
          estimates model macro indirect costs.
        </p>

        <div className="mt-5 grid gap-4 md:grid-cols-12">
          <div className="md:col-span-5">
            <label className="block text-[11px] font-medium uppercase tracking-wider text-slate-400">
              Cybercrime Category
            </label>
            <select
              value={calcCategoryId}
              onChange={(e) => setCalcCategoryId(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-700 bg-[#070B14] px-3.5 py-2.5 text-sm text-white focus:border-cyan-500 focus:outline-none"
            >
              {data.categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <label className="block text-[11px] font-medium uppercase tracking-wider text-slate-400">
              Baseline Year
            </label>
            <select
              value={calcStartYear}
              onChange={(e) => setCalcStartYear(Number(e.target.value))}
              className="mt-1 w-full rounded-xl border border-slate-700 bg-[#070B14] px-3.5 py-2.5 text-sm text-white focus:border-cyan-500 focus:outline-none"
            >
              <option value={2022}>2022</option>
              <option value={2023}>2023</option>
            </select>
          </div>

          <div className="md:col-span-4">
            <label className="block text-[11px] font-medium uppercase tracking-wider text-slate-400">
              Comparison Year
            </label>
            <select
              value={calcEndYear}
              onChange={(e) => setCalcEndYear(Number(e.target.value))}
              className="mt-1 w-full rounded-xl border border-slate-700 bg-[#070B14] px-3.5 py-2.5 text-sm text-white focus:border-cyan-500 focus:outline-none"
            >
              <option value={2023}>2023</option>
              <option value={2024}>2024</option>
            </select>
          </div>
        </div>

        {calcError && (
          <div className="mt-4 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200">
            {calcError}
          </div>
        )}

        {calcLoading ? (
          <div className="mt-4 flex items-center gap-2 text-xs text-slate-400">
            <Loader2 className="h-4 w-4 animate-spin text-cyan-400" />
            <span>Computing verified delta...</span>
          </div>
        ) : (
          calcResult && (
            <div className="mt-5 rounded-xl border border-slate-800 bg-[#070B14] p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-display text-base font-bold text-white">
                    {calcResult.category} ({calcResult.startYear} → {calcResult.endYear})
                  </span>
                  <div className="text-xs text-slate-400">
                    {calcResult.unit} • Source: {calcResult.source}
                  </div>
                </div>
                <span
                  className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] ${
                    CLASSIFICATION_STYLES[calcResult.dataType].cls
                  }`}
                >
                  {CLASSIFICATION_STYLES[calcResult.dataType].label}
                </span>
              </div>

              {calcResult.available ? (
                <div className="mt-4 grid gap-3 sm:grid-cols-4">
                  <div className="rounded-lg border border-slate-800 bg-[#0D1322] p-3">
                    <div className="text-[11px] text-slate-400">{calcResult.startYear} Value</div>
                    <div className="mt-1 font-mono text-lg font-bold text-white">
                      ${calcResult.startValue?.toLocaleString()}M
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-800 bg-[#0D1322] p-3">
                    <div className="text-[11px] text-slate-400">{calcResult.endYear} Value</div>
                    <div className="mt-1 font-mono text-lg font-bold text-cyan-300">
                      ${calcResult.endValue?.toLocaleString()}M
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-800 bg-[#0D1322] p-3">
                    <div className="text-[11px] text-slate-400">Period % Change</div>
                    <div
                      className={`mt-1 font-mono text-lg font-bold ${
                        (calcResult.percentChange || 0) >= 0 ? 'text-rose-300' : 'text-emerald-300'
                      }`}
                    >
                      {(calcResult.percentChange || 0) >= 0 ? '+' : ''}
                      {calcResult.percentChange}%
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-800 bg-[#0D1322] p-3">
                    <div className="text-[11px] text-slate-400">Annualized CAGR</div>
                    <div className="mt-1 font-mono text-lg font-bold text-white">
                      {(calcResult.cagrPercent || 0) >= 0 ? '+' : ''}
                      {calcResult.cagrPercent}%
                    </div>
                  </div>
                </div>
              ) : (
                <div className="mt-4 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
                  {calcResult.message}
                </div>
              )}

              <p className="mt-3 text-[11px] text-slate-400">
                Formula: <code>((End − Start) / Start) × 100</code>. {calcResult.message}
              </p>
            </div>
          )
        )}
      </section>

      {/* Section 9: Sources & Methodology Transparency */}
      <section className="rounded-2xl border border-slate-800 bg-[#0D1322] p-6">
        <div className="flex items-center gap-2.5">
          <BookOpen className="h-5 w-5 text-cyan-400" />
          <h2 className="font-display text-xl font-semibold text-white">
            Sources &amp; Methodology
          </h2>
        </div>
        <p className="mt-1 text-xs text-slate-400">
          Every figure displayed in the Cybercrime Economy Tracker is attributed below with its
          original report, collection window, and classification (actual reported vs. estimated vs.
          projected).
        </p>

        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[720px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-[11px] uppercase tracking-wider text-slate-400">
                <th className="py-2.5 pr-4">Source Organization</th>
                <th className="py-2.5 pr-4">Original Report / API</th>
                <th className="py-2.5 pr-4">Published</th>
                <th className="py-2.5 pr-4">Period</th>
                <th className="py-2.5 pr-4">Type</th>
                <th className="py-2.5">URL</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {data.sources.map((src) => {
                const badge = CLASSIFICATION_STYLES[src.dataType];
                return (
                  <tr key={src.id} className="align-top">
                    <td className="py-3 pr-4 font-medium text-white">
                      {src.organization}
                      <div className="mt-0.5 text-[11px] font-normal text-slate-400">
                        {src.notes}
                      </div>
                    </td>
                    <td className="py-3 pr-4 text-slate-300">{src.reportName}</td>
                    <td className="py-3 pr-4 font-mono text-slate-300">{src.publicationDate}</td>
                    <td className="py-3 pr-4 text-slate-400">{src.collectionPeriod}</td>
                    <td className="py-3 pr-4">
                      <span
                        className={`inline-block rounded-full border px-2 py-0.5 font-mono text-[10px] ${badge.cls}`}
                      >
                        {badge.label}
                      </span>
                    </td>
                    <td className="py-3">
                      <a
                        href={src.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-cyan-400 hover:underline"
                      >
                        Source <ExternalLink className="h-3 w-3" />
                      </a>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
