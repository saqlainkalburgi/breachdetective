import { AlertCircle, Globe, Info } from 'lucide-react';
import type { CountryIntel } from '../types';

interface WorldThreatMapProps {
  countries: CountryIntel[];
  selectedCountryCode: string;
  onSelectCountry: (code: string) => void;
}

// Equirectangular projection into a 800x400 SVG canvas
function project(lon: number, lat: number): { x: number; y: number } {
  const x = ((lon + 180) / 360) * 800;
  const y = ((90 - lat) / 180) * 400;
  return { x, y };
}

// Simplified clean continent outlines for dark tactical SVG map
const CONTINENT_PATHS = [
  // North America
  'M 92,68 L 195,52 L 265,78 L 252,126 L 210,152 L 190,185 L 155,175 L 126,142 L 105,105 Z',
  // South America
  'M 218,215 L 278,225 L 302,272 L 272,340 L 245,362 L 228,312 L 212,258 Z',
  // Europe
  'M 378,72 L 455,62 L 478,96 L 452,126 L 392,126 L 372,102 Z',
  // Africa
  'M 374,145 L 456,142 L 494,185 L 472,278 L 434,316 L 408,266 L 374,205 Z',
  // Asia
  'M 462,64 L 680,58 L 718,118 L 675,186 L 608,212 L 542,195 L 485,152 L 465,112 Z',
  // Australia
  'M 642,262 L 722,258 L 736,314 L 678,328 L 638,298 Z',
];

export function WorldThreatMap({
  countries,
  selectedCountryCode,
  onSelectCountry,
}: WorldThreatMapProps) {
  const selected =
    countries.find((c) => c.code === selectedCountryCode) || countries[0] || null;

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-100">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
        <div>
          <strong>Attribution &amp; Dataset Caveat:</strong> An IP address or victim complaint
          geography does <strong>not</strong> prove an attacker&apos;s nationality. Country rows
          reflect FBI IC3 victim reporting rankings (2023–2024) and World Bank nominal GDP; where
          country-level USD losses are not published, fields are marked{' '}
          <code className="text-amber-200">Data unavailable</code>.
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Interactive SVG World Map */}
        <div className="relative overflow-hidden rounded-2xl border border-slate-800 bg-[#070B14] p-4 lg:col-span-7">
          <div className="mb-2 flex items-center justify-between text-xs text-slate-400">
            <span className="flex items-center gap-1.5 font-medium text-slate-200">
              <Globe className="h-3.5 w-3.5 text-cyan-400" />
              Global Victim-Reporting &amp; Intelligence Map (Click a node)
            </span>
            <span className="font-mono text-[10px] text-slate-500">FBI IC3 2023–2024</span>
          </div>

          <svg viewBox="0 0 800 390" className="h-auto w-full select-none">
            <defs>
              <pattern id="mapGrid" width="40" height="40" patternUnits="userSpaceOnUse">
                <path
                  d="M 40 0 L 0 0 0 40"
                  fill="none"
                  stroke="rgba(34,211,238,0.06)"
                  strokeWidth="1"
                />
              </pattern>
            </defs>
            <rect width="800" height="390" fill="url(#mapGrid)" rx="12" />

            {CONTINENT_PATHS.map((d, i) => (
              <path
                key={i}
                d={d}
                fill="rgba(30, 41, 59, 0.72)"
                stroke="rgba(71, 85, 105, 0.6)"
                strokeWidth="1.2"
                strokeLinejoin="round"
              />
            ))}

            {countries.map((country) => {
              const { x, y } = project(country.lon, country.lat);
              const isSelected = selected?.code === country.code;
              const hasLossFigure = !country.reportedLossUsd.startsWith('Data unavailable');
              return (
                <g
                  key={country.code}
                  onClick={() => onSelectCountry(country.code)}
                  className="cursor-pointer"
                >
                  <circle
                    cx={x}
                    cy={y}
                    r={isSelected ? 14 : 9}
                    fill={
                      isSelected
                        ? 'rgba(34, 211, 238, 0.28)'
                        : hasLossFigure
                          ? 'rgba(244, 63, 94, 0.22)'
                          : 'rgba(56, 189, 248, 0.18)'
                    }
                  />
                  <circle
                    cx={x}
                    cy={y}
                    r={isSelected ? 6 : 4.5}
                    fill={
                      isSelected
                        ? '#22d3ee'
                        : hasLossFigure
                          ? '#f43f5e'
                          : '#38bdf8'
                    }
                    stroke="#070B14"
                    strokeWidth="1.5"
                  />
                  <text
                    x={x}
                    y={y - 11}
                    textAnchor="middle"
                    className="fill-slate-300 font-mono text-[9px] font-semibold"
                  >
                    {country.code}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Selected Country Intelligence Card */}
        <div className="rounded-2xl border border-slate-800 bg-[#0D1322] p-5 lg:col-span-5">
          {selected ? (
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="font-mono text-xs text-cyan-300">{selected.code}</div>
                  <h4 className="font-display text-xl font-bold text-white">{selected.name}</h4>
                </div>
                <span className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-[10px] text-slate-300">
                  {selected.source}
                </span>
              </div>

              <div className="space-y-2.5 text-xs">
                <div className="rounded-xl border border-slate-800 bg-[#070B14] p-3">
                  <div className="text-slate-400">Reported Financial Losses</div>
                  <div className="mt-1 font-mono font-semibold text-white">
                    {selected.reportedLossUsd}
                  </div>
                </div>

                <div className="rounded-xl border border-slate-800 bg-[#070B14] p-3">
                  <div className="text-slate-400">Country-Wise Reported Incidents</div>
                  <div className="mt-1 font-mono text-slate-200">
                    {selected.reportedComplaints}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <div className="rounded-xl border border-slate-800 bg-[#070B14] p-3">
                    <div className="text-slate-400">Phishing Activity</div>
                    <div className="mt-1 font-mono text-[11px] text-slate-200">
                      {selected.phishingActivity}
                    </div>
                  </div>
                  <div className="rounded-xl border border-slate-800 bg-[#070B14] p-3">
                    <div className="text-slate-400">Ransomware Reports</div>
                    <div className="mt-1 font-mono text-[11px] text-slate-200">
                      {selected.ransomwareReports}
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-800 bg-[#070B14] p-3">
                  <div className="text-slate-400">Malware / Vulnerability Telemetry</div>
                  <div className="mt-1 font-mono text-[11px] text-slate-200">
                    {selected.malwareActivity}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 text-[11px] text-slate-500">
                <Info className="h-3.5 w-3.5 shrink-0" />
                <span>Select any country pill or map node to inspect verified coverage.</span>
              </div>
            </div>
          ) : null}
        </div>
      </div>

      {/* Quick Country Selector Pills */}
      <div className="flex flex-wrap gap-2">
        {countries.map((c) => (
          <button
            key={c.code}
            type="button"
            onClick={() => onSelectCountry(c.code)}
            className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
              selected?.code === c.code
                ? 'border-cyan-500/50 bg-cyan-500/15 text-cyan-300'
                : 'border-slate-800 bg-[#0D1322] text-slate-400 hover:border-slate-700 hover:text-slate-200'
            }`}
          >
            {c.name} ({c.code})
          </button>
        ))}
      </div>
    </div>
  );
}
