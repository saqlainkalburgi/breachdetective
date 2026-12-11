import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Fingerprint,
  Flame,
  Loader2,
  Lock,
  MailSearch,
} from 'lucide-react';
import type { AuthConfig, AuthUser } from '../types';
import { api } from '../utils/api';
import { signInWithFirebaseGoogle } from '../utils/firebase';
import { BrandLogo } from './BrandLogo';

interface LoginPageProps {
  authConfig: AuthConfig | null;
  authLoadError?: string | null;
  onLoginSuccess: (user: AuthUser) => void;
}

export function LoginPage({ authConfig, authLoadError, onLoginSuccess }: LoginPageProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [demoName, setDemoName] = useState('Alex Mercer');
  const [demoEmail, setDemoEmail] = useState('alex.mercer@gmail.com');

  const handleFirebaseGoogleSignIn = async () => {
    if (!authConfig?.firebaseConfig) return;
    setLoading(true);
    setError(null);
    try {
      const idToken = await signInWithFirebaseGoogle(authConfig.firebaseConfig);
      const res = await api.loginWithFirebase(idToken);
      onLoginSuccess(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Firebase Google sign-in failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await api.loginWithDemoGoogle(demoName, demoEmail);
      onLoginSuccess(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="cyber-grid flex min-h-screen items-center justify-center bg-[#070B14] px-4 py-12 text-slate-100">
      <div className="grid w-full max-w-5xl overflow-hidden rounded-3xl border border-slate-800 bg-[#0D1322]/95 shadow-2xl lg:grid-cols-12">
        {/* Left Brand & Security Capabilities Column */}
        <div className="flex flex-col justify-between border-b border-slate-800 bg-gradient-to-br from-[#0F172A] via-[#0A101F] to-[#070B14] p-8 sm:p-10 lg:col-span-6 lg:border-r lg:border-b-0">
          <div>
            <BrandLogo
              size="lg"
              subtitle="MERN • XposedOrNot • Firebase Intelligence"
            />

            <h1 className="mt-8 font-display text-3xl font-bold tracking-tight text-white">
              Credential Exposure Intelligence Console
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-400">
              Sign in with Google via Firebase Authentication to audit breached email addresses,
              check passwords with zero-knowledge k-Anonymity, and manage your MongoDB watchlist.
            </p>

            <div className="mt-8 space-y-4">
              <div className="flex items-start gap-3">
                <div className="mt-0.5 rounded-lg border border-cyan-500/30 bg-cyan-500/10 p-2 text-cyan-300">
                  <MailSearch className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-white">
                    Live Email &amp; Analytics Scanner
                  </div>
                  <div className="text-xs text-slate-400">
                    Real-time exposure history, password risk quality, and yearwise breach trends.
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="mt-0.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-2 text-emerald-300">
                  <Fingerprint className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-white">
                    Zero-Knowledge Password Screening
                  </div>
                  <div className="text-xs text-slate-400">
                    Local SHA-1 &amp; NTLM hashing — plaintext passwords never leave your browser.
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="mt-0.5 rounded-lg border border-amber-500/30 bg-amber-500/10 p-2 text-amber-300">
                  <Flame className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-white">
                    Firebase Auth + MongoDB Sessions
                  </div>
                  <div className="text-xs text-slate-400">
                    Firebase ID tokens verified server-side via Firebase Admin SDK and persisted in
                    MongoDB.
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-8 flex items-center gap-2 border-t border-slate-800/80 pt-5 text-xs text-slate-500">
            <Lock className="h-3.5 w-3.5 text-emerald-400" />
            <span>Protected by signed HttpOnly session cookies</span>
          </div>
        </div>

        {/* Right Sign-In Column */}
        <div className="flex flex-col justify-center p-8 sm:p-10 lg:col-span-6">
          <div className="mx-auto w-full max-w-sm">
            <h2 className="font-display text-2xl font-bold text-white">Sign in to continue</h2>
            <p className="mt-1.5 text-sm text-slate-400">
              Authenticate with Google via Firebase to open BreachDetective.
            </p>

            {error && (
              <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-xs text-rose-200">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                <span>{error}</span>
              </div>
            )}

            {authConfig?.firebaseConfigured ? (
              <div className="mt-7 space-y-4">
                <button
                  type="button"
                  onClick={handleFirebaseGoogleSignIn}
                  disabled={loading}
                  className="flex w-full items-center justify-center gap-3 rounded-xl border border-slate-700 bg-white px-4 py-3.5 text-sm font-semibold text-slate-900 shadow transition hover:bg-slate-100 disabled:opacity-60"
                >
                  {loading ? (
                    <Loader2 className="h-5 w-5 animate-spin text-slate-700" />
                  ) : (
                    <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        fill="#4285F4"
                        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                      />
                    </svg>
                  )}
                  <span>{loading ? 'Signing in...' : 'Continue with Google'}</span>
                </button>

                <div className="flex items-center gap-2 rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-300">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>
                    Firebase Auth active for project{' '}
                    <code className="font-mono text-white">
                      {authConfig.firebaseConfig?.projectId}
                    </code>
                    .
                  </span>
                </div>
              </div>
            ) : (
              <div className="mt-6 space-y-5">
                {authLoadError ? (
                  <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-xs text-rose-100">
                    <div className="font-semibold text-rose-300">
                      Backend API Connection Error
                    </div>
                    <p className="mt-1 leading-relaxed text-rose-200/90">
                      Could not reach <code className="text-cyan-300">/api/auth/config</code> (
                      {authLoadError}). If you deployed the frontend on Vercel and the Express
                      server on Render, set{' '}
                      <code className="text-cyan-300">VITE_API_BASE_URL</code> in Vercel to your
                      Render URL (e.g.{' '}
                      <code className="text-cyan-300">https://your-service.onrender.com</code>) and
                      redeploy.
                    </p>
                  </div>
                ) : (
                  <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-100">
                    <div className="font-semibold text-amber-300">
                      Firebase Config Not Set in .env
                    </div>
                    <p className="mt-1 leading-relaxed text-amber-200/85">
                      Enable Google Sign-In in Firebase Console and add{' '}
                      <code className="text-cyan-300">FIREBASE_API_KEY</code>,{' '}
                      <code className="text-cyan-300">FIREBASE_AUTH_DOMAIN</code>,{' '}
                      <code className="text-cyan-300">FIREBASE_PROJECT_ID</code>, and{' '}
                      <code className="text-cyan-300">FIREBASE_APP_ID</code> to{' '}
                      <code className="text-cyan-300">.env</code>.
                    </p>
                    <a
                      href="https://console.firebase.google.com/"
                      target="_blank"
                      rel="noreferrer"
                      className="mt-2 inline-flex items-center gap-1 font-medium text-cyan-300 hover:underline"
                    >
                      Open Firebase Console <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                )}

                <form onSubmit={handleDemoLogin} className="space-y-3">
                  <div>
                    <label
                      htmlFor="demo-name"
                      className="block text-[11px] font-medium uppercase tracking-wider text-slate-400"
                    >
                      Display Name
                    </label>
                    <input
                      id="demo-name"
                      type="text"
                      required
                      value={demoName}
                      onChange={(e) => setDemoName(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-700 bg-[#070B14] px-3.5 py-2.5 text-sm text-white focus:border-cyan-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="demo-email"
                      className="block text-[11px] font-medium uppercase tracking-wider text-slate-400"
                    >
                      Google Email (Local Dev Preview)
                    </label>
                    <input
                      id="demo-email"
                      type="email"
                      required
                      value={demoEmail}
                      onChange={(e) => setDemoEmail(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-700 bg-[#070B14] px-3.5 py-2.5 text-sm text-white focus:border-cyan-500 focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="flex w-full items-center justify-center gap-3 rounded-xl border border-slate-700 bg-white px-4 py-3 text-sm font-semibold text-slate-900 shadow transition hover:bg-slate-100 disabled:opacity-60"
                  >
                    <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        fill="#4285F4"
                        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                      />
                    </svg>
                    <span>
                      {loading ? 'Signing in...' : 'Continue with Google (Local Dev)'}
                    </span>
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
