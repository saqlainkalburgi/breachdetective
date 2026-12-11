interface BrandLogoProps {
  size?: 'md' | 'lg';
  badge?: string;
}

export function BrandLogo({ size = 'md', badge }: BrandLogoProps) {
  const isLarge = size === 'lg';

  return (
    <div className={isLarge ? 'flex flex-col items-start gap-3' : 'flex items-center gap-3.5'}>
      <img
        src="/breachdetective-logo.jpg"
        alt="BreachDetective — Detect • Defend • Secure"
        className={
          isLarge
            ? 'h-auto w-full max-w-[430px] object-contain mix-blend-screen select-none'
            : 'h-14 w-auto object-contain mix-blend-screen select-none sm:h-[68px]'
        }
      />

      {badge && (
        <span
          className={
            isLarge
              ? 'inline-block rounded border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-0.5 font-mono text-[11px] text-cyan-300'
              : 'hidden rounded border border-slate-700/90 bg-slate-800/80 px-2 py-0.5 font-mono text-[10px] text-slate-300 xl:inline-block'
          }
        >
          {badge}
        </span>
      )}
    </div>
  );
}
