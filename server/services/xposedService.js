const XON_BASE = 'https://api.xposedornot.com';
const PWNED_PASSWORDS_BASE = 'https://api.pwnedpasswords.com';

const CRITICAL_DATA_CLASSES = new Set([
  'Passwords',
  'Password hints',
  'Credit cards',
  'Bank account numbers',
  'Social security numbers',
  'Auth Tokens',
  'Auth tokens',
  'Private Messages',
  'Private messages',
  'Security questions and answers',
  'Government issued IDs',
  'PINs',
]);

const HIGH_DATA_CLASSES = new Set([
  'Email addresses',
  'Phone numbers',
  'Physical addresses',
  'Dates of birth',
  'IP addresses',
  'Usernames',
  'Financial investments',
  'Taxation records',
]);

export function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());
}

export function isValidDomain(domain) {
  return /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)+$/i.test(
    String(domain || '').trim()
  );
}

export function maskEmail(email) {
  const clean = String(email || '').trim().toLowerCase();
  const [local, domain] = clean.split('@');
  if (!local || !domain) return '***';
  const visible = local.slice(0, Math.min(2, local.length));
  return `${visible}${'*'.repeat(Math.max(2, local.length - visible.length))}@${domain}`;
}

export function buildRemediationSteps(exposedClasses = [], breachCount = 0) {
  const steps = [];
  const classes = new Set(exposedClasses.map((c) => c.toLowerCase()));

  if (classes.has('passwords') || classes.has('password hints') || breachCount > 0) {
    steps.push({
      id: 'rotate-passwords',
      title: 'Rotate compromised passwords and eliminate password reuse across services',
      priority: 'critical',
      completed: false,
    });
  }

  steps.push({
    id: 'enable-mfa',
    title: 'Enable phishing-resistant MFA (Passkeys / Authenticator App) on primary accounts',
    priority: 'critical',
    completed: false,
  });

  if (classes.has('phone numbers')) {
    steps.push({
      id: 'carrier-pin',
      title: 'Set a carrier port-out / SIM-swap PIN with your mobile provider',
      priority: 'high',
      completed: false,
    });
  }

  if (
    classes.has('credit cards') ||
    classes.has('bank account numbers') ||
    classes.has('social security numbers')
  ) {
    steps.push({
      id: 'financial-freeze',
      title: 'Monitor bank statements and consider a credit bureau security freeze',
      priority: 'critical',
      completed: false,
    });
  }

  if (classes.has('auth tokens') || classes.has('private messages')) {
    steps.push({
      id: 'revoke-sessions',
      title: 'Revoke active OAuth sessions, API keys, and connected third-party apps',
      priority: 'high',
      completed: false,
    });
  }

  steps.push({
    id: 'phishing-audit',
    title: 'Watch for targeted phishing referencing exposed profile fields',
    priority: 'recommended',
    completed: false,
  });

  return steps;
}

export function calculateRiskScore(breaches = [], pastes = [], xonRiskScore = null) {
  if ((!breaches || breaches.length === 0) && (!pastes || pastes.length === 0)) {
    return {
      riskScore: 0,
      severity: 'safe',
      exposedClasses: [],
      recommendations: [],
    };
  }

  const classSet = new Set();
  let computed = 0;

  for (const breach of breaches) {
    computed += 12;
    const classes = Array.isArray(breach.DataClasses) ? breach.DataClasses : [];
    for (const c of classes) {
      classSet.add(c);
      if (CRITICAL_DATA_CLASSES.has(c)) computed += 9;
      else if (HIGH_DATA_CLASSES.has(c)) computed += 4;
      else computed += 2;
    }

    if (breach.IsSensitive) computed += 8;
    const year = Number.parseInt(String(breach.BreachDate || '').slice(0, 4), 10);
    if (!Number.isNaN(year) && year >= 2022) computed += 8;
  }

  computed += (pastes?.length || 0) * 10;
  const riskScore =
    typeof xonRiskScore === 'number' && !Number.isNaN(xonRiskScore)
      ? Math.min(100, Math.max(0, Math.round(xonRiskScore)))
      : Math.min(100, Math.max(8, Math.round(computed)));

  let severity = 'low';
  if (riskScore >= 80) severity = 'critical';
  else if (riskScore >= 55) severity = 'high';
  else if (riskScore >= 30) severity = 'medium';

  const exposedClasses = Array.from(classSet).sort();
  return {
    riskScore,
    severity,
    exposedClasses,
    recommendations: buildRemediationSteps(exposedClasses, breaches.length),
  };
}

function normalizeXonBreachDetail(b) {
  const dataClasses = String(b.xposed_data || '')
    .split(';')
    .map((s) => s.trim())
    .filter(Boolean);

  return {
    Name: b.breach,
    Title: b.breach,
    Domain: b.domain || '',
    Industry: b.industry || '',
    BreachDate: String(b.xposed_date || ''),
    AddedDate: String(b.added || ''),
    PwnCount: Number(b.xposed_records) || 0,
    Description: b.details || '',
    LogoPath: b.logo || '',
    PasswordRisk: b.password_risk || 'unknown',
    DataClasses: dataClasses,
    IsVerified: String(b.verified || '').toLowerCase() === 'yes',
    IsSensitive: false,
  };
}

function normalizeXonCatalogBreach(b) {
  return {
    Name: b.breachID,
    Title: b.breachID,
    Domain: b.domain || '',
    Industry: b.industry || '',
    BreachDate: String(b.breachedDate || '').slice(0, 10),
    AddedDate: String(b.addedDate || ''),
    PwnCount: Number(b.exposedRecords) || 0,
    Description: b.exposureDescription || '',
    LogoPath: b.logo || '',
    PasswordRisk: b.passwordRisk || 'unknown',
    DataClasses: Array.isArray(b.exposedData) ? b.exposedData : [],
    IsVerified: Boolean(b.verified),
    IsSensitive: Boolean(b.sensitive),
  };
}

function handleXonRateLimit(response, bodyJson) {
  if (response.status === 429) {
    const retryHeader = response.headers?.get?.('retry-after');
    const retryAfter = Number(bodyJson?.retry_after || retryHeader || 15) || 15;
    const err = new Error(
      bodyJson?.message || `XposedOrNot rate limit reached. Retry after ${retryAfter}s.`
    );
    err.statusCode = 429;
    err.retryAfter = retryAfter;
    throw err;
  }
}

export async function checkEmailBreaches(email, { fetchImpl = fetch } = {}) {
  const normalized = String(email || '').trim().toLowerCase();
  if (!isValidEmail(normalized)) {
    const err = new Error('Please enter a valid email address.');
    err.statusCode = 400;
    throw err;
  }

  const response = await fetchImpl(
    `${XON_BASE}/v1/breach-analytics?email=${encodeURIComponent(normalized)}`,
    {
      headers: {
        'User-Agent': process.env.APP_USER_AGENT || 'BreachDetective/1.0',
      },
    }
  );

  const data = await response.json().catch(() => null);
  handleXonRateLimit(response, data);

  if (!response.ok || !data) {
    const err = new Error(`XposedOrNot API error (HTTP ${response.status})`);
    err.statusCode = response.status >= 400 ? response.status : 502;
    throw err;
  }

  const rawBreaches = data.ExposedBreaches?.breaches_details || [];
  const breaches = rawBreaches.map(normalizeXonBreachDetail);

  const rawPastes = data.ExposedPastes?.pastes_details || [];
  const pastes = Array.isArray(rawPastes)
    ? rawPastes.map((p, idx) => ({
        Source: p.source || p.Source || 'Paste',
        Id: p.id || p.Id || String(idx + 1),
        Title: p.title || p.Title || null,
        Date: p.date || p.Date || null,
        EmailCount: Number(p.email_count || p.EmailCount || 0),
      }))
    : [];

  const xonRiskObj = Array.isArray(data.BreachMetrics?.risk)
    ? data.BreachMetrics.risk[0]
    : null;
  const xonRiskScore =
    xonRiskObj && typeof xonRiskObj.risk_score === 'number' ? xonRiskObj.risk_score : null;

  const passwordStrength = Array.isArray(data.BreachMetrics?.passwords_strength)
    ? data.BreachMetrics.passwords_strength[0] || null
    : null;

  const yearwiseRaw = Array.isArray(data.BreachMetrics?.yearwise_details)
    ? data.BreachMetrics.yearwise_details[0] || null
    : null;

  const yearwise = yearwiseRaw
    ? Object.entries(yearwiseRaw)
        .map(([k, v]) => ({ year: k.replace(/^y/, ''), count: Number(v) || 0 }))
        .filter((item) => item.count > 0)
        .sort((a, b) => a.year.localeCompare(b.year))
    : [];

  const metricsSummary = calculateRiskScore(breaches, pastes, xonRiskScore);

  return {
    email: normalized,
    provider: 'XposedOrNot',
    mode: 'live',
    breaches,
    pastes,
    passwordStrength,
    yearwise,
    ...metricsSummary,
    notice: null,
  };
}

export async function fetchDomainBreaches(domain, fetchImpl = fetch) {
  const clean = String(domain || '')
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .split('/')[0];

  if (!isValidDomain(clean)) {
    const err = new Error('Please enter a valid domain name (e.g. adobe.com).');
    err.statusCode = 400;
    throw err;
  }

  const response = await fetchImpl(
    `${XON_BASE}/v1/breaches?domain=${encodeURIComponent(clean)}`,
    { headers: { 'User-Agent': process.env.APP_USER_AGENT || 'BreachDetective/1.0' } }
  );

  const data = await response.json().catch(() => null);
  handleXonRateLimit(response, data);

  if (response.status === 404) {
    return {
      domain: clean,
      breaches: [],
      ...calculateRiskScore([], []),
    };
  }

  if (!response.ok || !data) {
    const err = new Error(`XposedOrNot domain lookup returned HTTP ${response.status}`);
    err.statusCode = response.status >= 400 ? response.status : 502;
    throw err;
  }

  const rawList = Array.isArray(data.exposedBreaches) ? data.exposedBreaches : [];
  const breaches = rawList.map(normalizeXonCatalogBreach);

  return {
    domain: clean,
    breaches,
    ...calculateRiskScore(breaches, []),
  };
}

export async function fetchLiveBreachCatalog(fetchImpl = fetch) {
  const response = await fetchImpl(`${XON_BASE}/v1/breaches`, {
    headers: { 'User-Agent': process.env.APP_USER_AGENT || 'BreachDetective/1.0' },
  });

  const data = await response.json().catch(() => null);
  handleXonRateLimit(response, data);

  if (!response.ok || !data) {
    const err = new Error(`XposedOrNot breaches catalog returned HTTP ${response.status}`);
    err.statusCode = response.status >= 400 ? response.status : 502;
    throw err;
  }

  const rawList = Array.isArray(data.exposedBreaches) ? data.exposedBreaches : [];
  return rawList.map(normalizeXonCatalogBreach);
}

export async function fetchXonMetrics(fetchImpl = fetch) {
  const response = await fetchImpl(`${XON_BASE}/v1/metrics`, {
    headers: { 'User-Agent': process.env.APP_USER_AGENT || 'BreachDetective/1.0' },
  });
  if (!response.ok) {
    const err = new Error(`XposedOrNot metrics returned HTTP ${response.status}`);
    err.statusCode = response.status;
    throw err;
  }
  return response.json();
}

export async function fetchXonPulse(fetchImpl = fetch) {
  const response = await fetchImpl(`${XON_BASE}/v1/xon-pulse`, {
    headers: { 'User-Agent': process.env.APP_USER_AGENT || 'BreachDetective/1.0' },
  });
  if (!response.ok) {
    const err = new Error(`XposedOrNot pulse returned HTTP ${response.status}`);
    err.statusCode = response.status;
    throw err;
  }
  const json = await response.json();
  return Array.isArray(json.data) ? json.data : [];
}

export async function fetchVerifiedDomainBreaches(apiKey, fetchImpl = fetch) {
  const key = String(apiKey || process.env.XON_API_KEY || '').trim();
  if (!key) {
    const err = new Error('An XposedOrNot CxO Dashboard x-api-key is required for verified domain monitoring.');
    err.statusCode = 400;
    throw err;
  }

  const response = await fetchImpl(`${XON_BASE}/v1/domain-breaches/`, {
    method: 'POST',
    headers: {
      'x-api-key': key,
      'Content-Length': '0',
      'User-Agent': process.env.APP_USER_AGENT || 'BreachDetective/1.0',
    },
  });

  const data = await response.json().catch(() => null);
  handleXonRateLimit(response, data);

  if (!response.ok) {
    const err = new Error(data?.message || `XposedOrNot verified domain lookup returned HTTP ${response.status}`);
    err.statusCode = response.status;
    throw err;
  }

  return data;
}

export async function checkPasswordRange(prefix, { mode = 'sha1', fetchImpl = fetch } = {}) {
  const normalized = String(prefix || '').trim().toUpperCase();
  if (!/^[0-9A-F]{5}$/.test(normalized)) {
    const err = new Error('Hash prefix must be exactly 5 hexadecimal characters.');
    err.statusCode = 400;
    throw err;
  }

  const normalizedMode = String(mode || 'sha1').toLowerCase() === 'ntlm' ? 'ntlm' : 'sha1';
  const query = normalizedMode === 'ntlm' ? '?mode=ntlm' : '';

  const response = await fetchImpl(`${PWNED_PASSWORDS_BASE}/range/${normalized}${query}`, {
    headers: {
      'User-Agent': process.env.APP_USER_AGENT || 'BreachDetective/1.0',
      'Add-Padding': 'true',
    },
  });

  if (!response.ok) {
    const err = new Error(`Pwned Passwords API returned HTTP ${response.status}`);
    err.statusCode = response.status === 429 ? 429 : 502;
    throw err;
  }

  const rawText = await response.text();
  const lines = rawText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  return {
    prefix: normalized,
    mode: normalizedMode,
    isPadded: true,
    candidateCount: lines.length,
    rawText,
  };
}
