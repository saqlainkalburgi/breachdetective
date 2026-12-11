import { useId } from 'react';

interface BrandLogoProps {
  size?: 'md' | 'lg';
  badge?: string;
  subtitle?: string;
}

export function BrandLogo({ size = 'md', badge, subtitle }: BrandLogoProps) {
  const uid = useId().replace(/:/g, '');
  const strokeGrad = `bd-stroke-${uid}`;
  const fillGrad = `bd-fill-${uid}`;

  const isLarge = size === 'lg';

  return (
    <div className="flex items-center gap-3.5">
      {/* Enterprise Vector Shield Emblem */}
      <div
        className={`relative flex shrink-0 items-center justify-center border border-cyan-500/30 bg-gradient-to-br from-[#0F1B33] to-[#070B14] shadow-[0_0_24px_rgba(34,211,238,0.16)] ${
          isLarge ? 'h-12 w-12 rounded-2xl' : 'h-10 w-10 rounded-xl'
        }`}
      >
        <svg
          viewBox="0 0 36 36"
          className={isLarge ? 'h-7 w-7' : 'h-6 w-6'}
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={strokeGrad} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#22d3ee" />
              <stop offset="100%" stopColor="#38bdf8" />
            </linearGradient>
            <linearGradient id={fillGrad} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#0ea5e9" stopOpacity="0.04" />
            </linearGradient>
          </defs>

          {/* Outer Shield */}
          <path
            d="M18 3.5L30 8.5V17.5C30 25.1 24.9 30.8 18 33C11.1 30.8 6 25.1 6 17.5V8.5L18 3.5Z"
            fill={`url(#${fillGrad})`}
            stroke={`url(#${strokeGrad})`}
            strokeWidth="2"
            strokeLinejoin="round"
          />

          {/* Inner Shield Accent */}
          <path
            d="M18 7L26.5 10.6V17.3C26.5 23 22.8 27.4 18 29.3C13.2 27.4 9.5 23 9.5 17.3V10.6L18 7Z"
            fill="none"
            stroke="rgba(148, 163, 184, 0.22)"
            strokeWidth="1"
          />

          {/* Verified Security Check / Lock Core */}
          <path
            d="M13.5 18.2L16.6 21.3L22.8 14.8"
            fill="none"
            stroke="#22d3ee"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      {/* Crisp Brand Wordmark */}
      <div>
        <div className="flex flex-wrap items-center gap-2.5">
          <span
            className={`font-display font-bold tracking-tight ${
              isLarge ? 'text-2xl sm:text-[26px]' : 'text-lg sm:text-xl'
            }`}
          >
            <span className="text-white">Breach</span>
            <span className="text-cyan-400">Detective</span>
          </span>
          {badge && (
            <span className="hidden rounded border border-slate-700/90 bg-slate-800/80 px-2 py-0.5 font-mono text-[10px] font-medium text-slate-300 sm:inline-block">
              {badge}
            </span>
          )}
        </div>
        {subtitle && (
          <p className="mt-0.5 text-xs text-slate-400">{subtitle}</p>
        )}
      </div>
    </div>
  );
}
