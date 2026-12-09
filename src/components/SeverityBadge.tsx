import type { Severity } from '../types';

const CONFIG: Record<Severity, { label: string; classes: string; bar: string }> = {
  safe: {
    label: 'NO EXPOSURE',
    classes: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    bar: 'bg-emerald-400',
  },
  low: {
    label: 'LOW RISK',
    classes: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
    bar: 'bg-cyan-400',
  },
  medium: {
    label: 'MODERATE RISK',
    classes: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    bar: 'bg-amber-400',
  },
  high: {
    label: 'HIGH RISK',
    classes: 'bg-orange-500/15 text-orange-300 border-orange-500/30',
    bar: 'bg-orange-400',
  },
  critical: {
    label: 'CRITICAL EXPOSURE',
    classes: 'bg-rose-500/15 text-rose-300 border-rose-500/40',
    bar: 'bg-rose-500',
  },
};

export function SeverityBadge({ severity }: { severity: Severity }) {
  const cfg = CONFIG[severity] || CONFIG.low;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wider ${cfg.classes}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${cfg.bar}`} />
      {cfg.label}
    </span>
  );
}

export function getRiskStrokeColor(severity: Severity): string {
  switch (severity) {
    case 'safe':
      return '#34d399';
    case 'low':
      return '#22d3ee';
    case 'medium':
      return '#fbbf24';
    case 'high':
      return '#fb923c';
    case 'critical':
      return '#f43f5e';
    default:
      return '#22d3ee';
  }
}
