import type {
  AuthConfig,
  AuthUser,
  BreachesCatalogResponse,
  DomainCheckResult,
  EconomyCalculationResult,
  EconomyOverview,
  EmailCheckResult,
  HealthStatus,
  PulseItem,
  ScanRecord,
  WatchlistItem,
  XonMetrics,
} from '../types';

const API_BASE = String(import.meta.env.VITE_API_BASE_URL || '')
  .trim()
  .replace(/\/+$/, '');
const SESSION_TOKEN_KEY = 'bd_cross_origin_session';

function saveSessionToken(token?: string) {
  if (!token) return;
  try {
    sessionStorage.setItem(SESSION_TOKEN_KEY, token);
  } catch {
    // Ignore storage error
  }
}

function getSessionToken(): string {
  try {
    return sessionStorage.getItem(SESSION_TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

function clearSessionToken() {
  try {
    sessionStorage.removeItem(SESSION_TOKEN_KEY);
  } catch {
    // Ignore storage error
  }
}

async function request<T>(url: string, options: RequestInit = {}, apiKey?: string): Promise<T> {
  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (apiKey && apiKey.trim()) {
    headers.set('x-api-key', apiKey.trim());
  }
  const token = getSessionToken();
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const targetUrl = url.startsWith('/api') ? `${API_BASE}${url}` : url;
  const response = await fetch(targetUrl, {
    ...options,
    headers,
    credentials: 'include',
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || `Request failed with HTTP ${response.status}`);
  }
  return data as T;
}

export const api = {
  getAuthConfig: () => request<AuthConfig>('/api/auth/config'),

  getMe: () => request<{ authenticated: boolean; user: AuthUser | null }>('/api/auth/me'),

  loginWithFirebase: async (idToken: string) => {
    const res = await request<{ authenticated: boolean; user: AuthUser; sessionToken?: string }>(
      '/api/auth/firebase',
      {
        method: 'POST',
        body: JSON.stringify({ idToken }),
      }
    );
    saveSessionToken(res.sessionToken);
    return res;
  },

  loginWithDemoGoogle: async (name: string, email: string) => {
    const res = await request<{ authenticated: boolean; user: AuthUser; sessionToken?: string }>(
      '/api/auth/demo-google',
      {
        method: 'POST',
        body: JSON.stringify({ name, email }),
      }
    );
    saveSessionToken(res.sessionToken);
    return res;
  },

  logout: async () => {
    clearSessionToken();
    return request<{ ok: boolean }>('/api/auth/logout', { method: 'POST' });
  },

  getHealth: () => request<HealthStatus>('/api/health'),

  checkEmail: (email: string) =>
    request<EmailCheckResult>('/api/check-email', {
      method: 'POST',
      body: JSON.stringify({ email }),
    }),

  checkDomain: (domain: string) =>
    request<DomainCheckResult>(`/api/domain-breaches/${encodeURIComponent(domain.trim())}`),

  getMetrics: () => request<{ source: string; metrics: XonMetrics }>('/api/metrics'),

  getPulse: () => request<{ source: string; items: PulseItem[] }>('/api/pulse'),

  getPasswordRange: (prefix: string, mode: 'sha1' | 'ntlm' = 'sha1') =>
    request<{
      prefix: string;
      mode: 'sha1' | 'ntlm';
      isPadded: boolean;
      candidateCount: number;
      rawText: string;
    }>(`/api/password-range/${encodeURIComponent(prefix)}?mode=${mode}`),

  logPasswordScan: (prefix: string, pwnedOccurrences: number, mode: 'sha1' | 'ntlm' = 'sha1') =>
    request<ScanRecord>('/api/password-scan-log', {
      method: 'POST',
      body: JSON.stringify({ prefix, pwnedOccurrences, mode }),
    }),

  getBreaches: (params: {
    search?: string;
    dataClass?: string;
    verifiedOnly?: boolean;
    sortBy?: 'pwnCount' | 'date';
  }) => {
    const qs = new URLSearchParams();
    if (params.search) qs.set('search', params.search);
    if (params.dataClass) qs.set('dataClass', params.dataClass);
    if (params.verifiedOnly) qs.set('verifiedOnly', 'true');
    if (params.sortBy) qs.set('sortBy', params.sortBy);
    return request<BreachesCatalogResponse>(`/api/breaches?${qs.toString()}`);
  },

  getScans: () => request<{ scans: ScanRecord[] }>('/api/scans'),

  clearScans: () => request<{ ok: boolean }>('/api/scans', { method: 'DELETE' }),

  getWatchlist: () => request<{ items: WatchlistItem[] }>('/api/watchlist'),

  addToWatchlist: (email: string, label: string) =>
    request<{ item: WatchlistItem; lookupResult: EmailCheckResult }>('/api/watchlist', {
      method: 'POST',
      body: JSON.stringify({ email, label }),
    }),

  recheckWatchlist: (id: string) =>
    request<{ item: WatchlistItem; lookupResult: EmailCheckResult }>(
      `/api/watchlist/${encodeURIComponent(id)}/recheck`,
      { method: 'POST' }
    ),

  toggleRemediation: (id: string, stepId: string) =>
    request<{ item: WatchlistItem }>(
      `/api/watchlist/${encodeURIComponent(id)}/remediation/${encodeURIComponent(stepId)}`,
      { method: 'PATCH' }
    ),

  removeWatchlist: (id: string) =>
    request<{ ok: boolean }>(`/api/watchlist/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  getEconomyOverview: () => request<EconomyOverview>('/api/economy/overview'),

  calculateEconomyImpact: (payload: {
    categoryId: string;
    startYear: number;
    endYear: number;
  }) =>
    request<EconomyCalculationResult>('/api/economy/calculate', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};
