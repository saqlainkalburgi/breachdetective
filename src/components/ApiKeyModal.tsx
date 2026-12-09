import { useState } from 'react';
import { CheckCircle2, ExternalLink, KeyRound, ShieldCheck, X } from 'lucide-react';

interface ApiKeyModalProps {
  isOpen: boolean;
  hasServerApiKey: boolean;
  customApiKey: string;
  onSaveKey: (key: string) => void;
  onClose: () => void;
}

export function ApiKeyModal({
  isOpen,
  hasServerApiKey,
  customApiKey,
  onSaveKey,
  onClose,
}: ApiKeyModalProps) {
  const [draft, setDraft] = useState(customApiKey);

  if (!isOpen) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveKey(draft.trim());
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl border border-slate-800 bg-[#0D1322] p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-500/30 bg-cyan-500/10 text-cyan-400">
              <KeyRound className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-semibold text-white">
                Have I Been Pwned API v3 Settings
              </h2>
              <p className="text-xs text-slate-400">
                Configure live email &amp; paste breach queries
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 space-y-3 rounded-xl border border-slate-800 bg-slate-900/60 p-4 text-xs text-slate-300">
          <div className="flex items-center gap-2 font-medium text-emerald-300">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>General APIs &amp; Integration Test Key work out of the box</span>
          </div>
          <p className="leading-relaxed text-slate-400">
            <strong>Password k-Anonymity</strong> (SHA-1 &amp; NTLM),{' '}
            <strong>Website/Domain Breaches</strong>, <strong>Latest Breach</strong>,{' '}
            <strong>Data Classes</strong>, and <strong>Global Breach Catalog</strong> all run live
            without a key. Queries to <code className="text-cyan-300">@hibp-integration-tests.com</code>{' '}
            automatically use HIBP&apos;s official Test Key (<code className="text-cyan-300">0000...0000</code>).
          </p>
          {hasServerApiKey && (
            <div className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-emerald-300">
              <ShieldCheck className="h-4 w-4 shrink-0" />
              <span>A server-side HIBP_API_KEY is already active in your .env configuration.</span>
            </div>
          )}
        </div>

        <form onSubmit={handleSave} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="hibp-key-input"
              className="block text-xs font-medium uppercase tracking-wider text-slate-400"
            >
              Session HIBP API Key (optional override)
            </label>
            <input
              id="hibp-key-input"
              type="password"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="32-character hex key (kept only in browser sessionStorage)"
              className="mt-1.5 w-full rounded-xl border border-slate-700 bg-[#070B14] px-3.5 py-2.5 font-mono text-sm text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
            />
            <p className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500">
              <span>Sent strictly to your local Express proxy via x-hibp-api-key.</span>
              <a
                href="https://haveibeenpwned.com/API/Key"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-cyan-400 hover:underline"
              >
                Get API Key <ExternalLink className="h-3 w-3" />
              </a>
            </p>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            {customApiKey && (
              <button
                type="button"
                onClick={() => {
                  setDraft('');
                  onSaveKey('');
                  onClose();
                }}
                className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-xs font-medium text-rose-300 hover:bg-rose-500/20"
              >
                Clear Session Key
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-400"
            >
              Save Key
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
