import { useState } from 'react';
import {
  AlertOctagon,
  Eye,
  EyeOff,
  Fingerprint,
  Lock,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { api } from '../utils/api';
import { evaluatePasswordStrength, ntlmHex, sha1Hex } from '../utils/crypto';

interface PasswordCheckOutcome {
  mode: 'sha1' | 'ntlm';
  prefix: string;
  suffixPreview: string;
  candidateCount: number;
  isPadded: boolean;
  occurrences: number;
  checkedAt: string;
}

export function PasswordScanner({ onScanComplete }: { onScanComplete: () => void }) {
  const [password, setPassword] = useState('');
  const [hashMode, setHashMode] = useState<'sha1' | 'ntlm'>('sha1');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<PasswordCheckOutcome | null>(null);

  const strength = evaluatePasswordStrength(password);

  const handleCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password) return;

    setLoading(true);
    setError(null);
    try {
      const fullHash = hashMode === 'ntlm' ? ntlmHex(password) : await sha1Hex(password);
      const prefix = fullHash.slice(0, 5);
      const suffix = fullHash.slice(5);

      const rangeResp = await api.getPasswordRange(prefix, hashMode);
      const lines = rangeResp.rawText.split(/\r?\n/);

      let occurrences = 0;
      for (const line of lines) {
        const [hashSuffix, countStr] = line.trim().split(':');
        if (hashSuffix === suffix) {
          occurrences = Number.parseInt(countStr || '0', 10) || 0;
          break;
        }
      }

      setOutcome({
        mode: hashMode,
        prefix,
        suffixPreview: `${suffix.slice(0, 4)}••••••••••••••••••${suffix.slice(-4)}`,
        candidateCount: rangeResp.candidateCount,
        isPadded: rangeResp.isPadded,
        occurrences,
        checkedAt: new Date().toLocaleTimeString(),
      });

      await api.logPasswordScan(prefix, occurrences, hashMode).catch(() => {});
      onScanComplete();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to verify password exposure.');
    } finally {
      setLoading(false);
    }
  };

  const strengthColors = [
    'bg-rose-500',
    'bg-orange-500',
    'bg-amber-400',
    'bg-cyan-400',
    'bg-emerald-400',
  ];

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-800/90 bg-[#0D1322]/90 p-6 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-xl font-semibold text-white">
                Zero-Knowledge Password Checker
              </h2>
              <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                FREE LIVE HIBP k-ANONYMITY
              </span>
            </div>
            <p className="mt-1 text-sm text-slate-400">
              Hashed locally in your browser with{' '}
              <code className="text-cyan-300">{hashMode.toUpperCase()}</code>. Only the 5-char
              prefix is sent to <code className="text-cyan-300">api.pwnedpasswords.com</code> with{' '}
              <code className="text-cyan-300">Add-Padding: true</code>.
            </p>
          </div>

          <div className="inline-flex rounded-xl border border-slate-700 bg-[#070B14] p-1 text-xs">
            <button
              type="button"
              onClick={() => setHashMode('sha1')}
              className={`rounded-lg px-3 py-1.5 font-mono font-semibold transition ${
                hashMode === 'sha1'
                  ? 'bg-cyan-500 text-slate-950'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              SHA-1
            </button>
            <button
              type="button"
              onClick={() => setHashMode('ntlm')}
              className={`rounded-lg px-3 py-1.5 font-mono font-semibold transition ${
                hashMode === 'ntlm'
                  ? 'bg-cyan-500 text-slate-950'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              NTLM (?mode=ntlm)
            </button>
          </div>
        </div>

        <form onSubmit={handleCheck} className="mt-5 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Lock className="pointer-events-none absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-slate-500" />
            <input
              type={showPassword ? 'text' : 'password'}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Type a password to test against Pwned Passwords (checked on submit, never incremental)"
              className="w-full rounded-xl border border-slate-700 bg-[#070B14] py-3.5 pr-12 pl-12 font-mono text-sm text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/20"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute top-1/2 right-3 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>

          <button
            type="submit"
            disabled={loading || !password}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-cyan-500 px-6 py-3.5 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Fingerprint className="h-4 w-4" />
            <span>{loading ? 'Checking HIBP...' : 'Check Password'}</span>
          </button>
        </form>

        {password && (
          <div className="mt-5 rounded-xl border border-slate-800 bg-[#070B14] p-4">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400">
                Local Entropy Estimate:{' '}
                <strong className="font-mono text-white">{strength.entropyBits} bits</strong>
              </span>
              <span className="font-semibold text-slate-200">{strength.label}</span>
            </div>
            <div className="mt-2 grid grid-cols-5 gap-1.5">
              {[0, 1, 2, 3, 4].map((idx) => (
                <div
                  key={idx}
                  className={`h-1.5 rounded-full transition ${
                    idx <= strength.score ? strengthColors[strength.score] : 'bg-slate-800'
                  }`}
                />
              ))}
            </div>
          </div>
        )}

        {error && (
          <div className="mt-4 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-sm text-rose-200">
            {error}
          </div>
        )}
      </div>

      {outcome && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div
            className={`rounded-2xl border p-6 lg:col-span-6 ${
              outcome.occurrences > 0
                ? 'border-rose-500/40 bg-rose-500/10'
                : 'border-emerald-500/30 bg-emerald-500/10'
            }`}
          >
            <div className="flex items-start gap-4">
              <div
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border ${
                  outcome.occurrences > 0
                    ? 'border-rose-500/40 bg-rose-500/20 text-rose-300'
                    : 'border-emerald-500/40 bg-emerald-500/20 text-emerald-300'
                }`}
              >
                {outcome.occurrences > 0 ? (
                  <AlertOctagon className="h-6 w-6" />
                ) : (
                  <ShieldCheck className="h-6 w-6" />
                )}
              </div>
              <div>
                <h3 className="font-display text-xl font-bold text-white">
                  {outcome.occurrences > 0
                    ? `Compromised Password (${outcome.occurrences.toLocaleString()}× seen)`
                    : 'Zero Matches in Pwned Passwords'}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-300">
                  {outcome.occurrences > 0
                    ? `This exact password has appeared ${outcome.occurrences.toLocaleString()} times in public data breaches. Credential stuffing bots actively test it — replace it immediately.`
                    : 'This password was not found in the HIBP Pwned Passwords corpus. Make sure it is unique to a single account and at least 12+ characters.'}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-[#0D1322] p-6 lg:col-span-6">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-cyan-300">
              <Sparkles className="h-4 w-4" />
              <span>k-Anonymity Privacy Telemetry ({outcome.mode.toUpperCase()})</span>
            </div>
            <div className="mt-4 space-y-3 font-mono text-xs">
              <div className="flex items-center justify-between rounded-lg border border-slate-800 bg-[#070B14] px-3.5 py-2.5">
                <span className="text-slate-400">1. Sent 5-char {outcome.mode.toUpperCase()} Prefix:</span>
                <span className="rounded bg-cyan-500/20 px-2 py-0.5 font-semibold text-cyan-300">
                  {outcome.prefix}
                </span>
              </div>
              <div className="flex items-center justify-between rounded-lg border border-slate-800 bg-[#070B14] px-3.5 py-2.5">
                <span className="text-slate-400">2. Kept Local (Never Sent):</span>
                <span className="text-slate-300">{outcome.suffixPreview}</span>
              </div>
              <div className="flex items-center justify-between rounded-lg border border-slate-800 bg-[#070B14] px-3.5 py-2.5">
                <span className="text-slate-400">3. Padded Suffixes Checked Locally:</span>
                <span className="text-emerald-300">
                  {outcome.candidateCount.toLocaleString()} ({outcome.isPadded ? 'Add-Padding: true' : 'unpadded'})
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
