import crypto from 'node:crypto';

const HIBP_CORE_BASE = 'https://haveibeenpwned.com/api/v3';
const PWNED_PASSWORDS_BASE = 'https://api.pwnedpasswords.com';
export const HIBP_TEST_API_KEY = '00000000000000000000000000000000';
const TEST_EMAIL_DOMAIN = '@hibp-integration-tests.com';

const CRITICAL_DATA_CLASSES = new Set([
  'Passwords',
  'Password hints',
  'Credit cards',
  'Bank account numbers',
  'Social security numbers',
  'Auth tokens',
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

const DEMO_BREACHES_POOL = [
  {
    Name: 'Adobe',
    Title: 'Adobe',
    Domain: 'adobe.com',
    BreachDate: '2013-10-04',
    AddedDate: '2013-12-04T00:00:00Z',
    ModifiedDate: '2022-05-15T23:52:49Z',
    PwnCount: 152445165,
    Description:
      'In October 2013, 153 million Adobe accounts were breached with each containing an internal ID, username, email, encrypted password and a password hint in plain text.',
    LogoPath: 'https://haveibeenpwned.com/Content/Images/PwnedLogos/Adobe.png',
    DataClasses: ['Email addresses', 'Password hints', 'Passwords', 'Usernames'],
    IsVerified: true,
    IsFabricated: false,
    IsSensitive: false,
    IsRetired: false,
    IsSpamList: false,
    IsMalware: false,
  },
  {
    Name: 'LinkedIn',
    Title: 'LinkedIn',
    Domain: 'linkedin.com',
    BreachDate: '2012-05-05',
    AddedDate: '2016-05-21T21:35:40Z',
    ModifiedDate: '2016-05-21T21:35:40Z',
    PwnCount: 164611595,
    Description:
      'In May 2016, LinkedIn had 164 million email addresses and passwords exposed. Originally hacked in 2012, the data remained out of sight until being offered for sale on a dark market site.',
    LogoPath: 'https://haveibeenpwned.com/Content/Images/PwnedLogos/LinkedIn.png',
    DataClasses: ['Email addresses', 'Passwords'],
    IsVerified: true,
    IsFabricated: false,
    IsSensitive: false,
    IsRetired: false,
    IsSpamList: false,
    IsMalware: false,
  },
  {
    Name: 'Canva',
    Title: 'Canva',
    Domain: 'canva.com',
    BreachDate: '2019-05-24',
    AddedDate: '2019-06-13T08:13:00Z',
    ModifiedDate: '2019-06-13T08:13:00Z',
    PwnCount: 137272116,
    Description:
      'In May 2019, the graphic design tool website Canva suffered a data breach that impacted 137 million users including email addresses, usernames, names, cities of residence and salted bcrypt password hashes.',
    LogoPath: 'https://haveibeenpwned.com/Content/Images/PwnedLogos/Canva.png',
    DataClasses: ['Email addresses', 'Geographic locations', 'Names', 'Passwords', 'Usernames'],
    IsVerified: true,
    IsFabricated: false,
    IsSensitive: false,
    IsRetired: false,
    IsSpamList: false,
    IsMalware: false,
  },
  {
    Name: 'Dropbox',
    Title: 'Dropbox',
    Domain: 'dropbox.com',
    BreachDate: '2012-07-01',
    AddedDate: '2016-08-31T00:19:19Z',
    ModifiedDate: '2016-08-31T00:19:19Z',
    PwnCount: 68648009,
    Description:
      'In mid-2012, Dropbox suffered a data breach which exposed the stored credentials of tens of millions of their customers including email addresses and salted hashes of passwords.',
    LogoPath: 'https://haveibeenpwned.com/Content/Images/PwnedLogos/Dropbox.png',
    DataClasses: ['Email addresses', 'Passwords'],
    IsVerified: true,
    IsFabricated: false,
    IsSensitive: false,
    IsRetired: false,
    IsSpamList: false,
    IsMalware: false,
  },
];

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
  const classes = new Set(exposedClasses);

  if (classes.has('Passwords') || classes.has('Password hints') || breachCount > 0) {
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

  if (classes.has('Phone numbers')) {
    steps.push({
      id: 'carrier-pin',
      title: 'Set a carrier port-out / SIM-swap PIN with your mobile provider',
      priority: 'high',
      completed: false,
    });
  }

  if (
    classes.has('Credit cards') ||
    classes.has('Bank account numbers') ||
    classes.has('Social security numbers')
  ) {
    steps.push({
      id: 'financial-freeze',
      title: 'Monitor bank statements and consider a credit bureau security freeze',
      priority: 'critical',
      completed: false,
    });
  }

  if (classes.has('Auth tokens') || classes.has('Private messages')) {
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

export function calculateRiskScore(breaches = [], pastes = []) {
  if ((!breaches || breaches.length === 0) && (!pastes || pastes.length === 0)) {
    return {
      riskScore: 0,
      severity: 'safe',
      exposedClasses: [],
      recommendations: [],
    };
  }

  const classSet = new Set();
  let score = 0;

  for (const breach of breaches) {
    score += 12;
    const classes = Array.isArray(breach.DataClasses) ? breach.DataClasses : [];
    for (const c of classes) {
      classSet.add(c);
      if (CRITICAL_DATA_CLASSES.has(c)) score += 9;
      else if (HIGH_DATA_CLASSES.has(c)) score += 4;
      else score += 2;
    }

    if (breach.IsSensitive) score += 8;
    const year = Number.parseInt(String(breach.BreachDate || '').slice(0, 4), 10);
    if (!Number.isNaN(year) && year >= 2022) score += 8;
  }

  score += (pastes?.length || 0) * 10;
  const riskScore = Math.min(100, Math.max(8, Math.round(score)));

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

export function getUserAgent() {
  return process.env.HIBP_USER_AGENT || 'BreachDetective/1.0';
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
      'User-Agent': getUserAgent(),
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

export async function fetchLiveBreachCatalog(fetchImpl = fetch) {
  const response = await fetchImpl(`${HIBP_CORE_BASE}/breaches`, {
    headers: { 'User-Agent': getUserAgent() },
  });

  if (!response.ok) {
    const err = new Error(`HIBP breaches catalog returned HTTP ${response.status}`);
    err.statusCode = response.status;
    throw err;
  }

  return response.json();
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
    `${HIBP_CORE_BASE}/breaches?Domain=${encodeURIComponent(clean)}`,
    { headers: { 'User-Agent': getUserAgent() } }
  );

  if (!response.ok) {
    const err = new Error(`HIBP domain breaches lookup returned HTTP ${response.status}`);
    err.statusCode = response.status;
    throw err;
  }

  const breaches = await response.json();
  return {
    domain: clean,
    breaches,
    ...calculateRiskScore(breaches, []),
  };
}

export async function fetchSingleBreach(name, fetchImpl = fetch) {
  const clean = String(name || '').trim();
  if (!clean) {
    const err = new Error('Breach name is required.');
    err.statusCode = 400;
    throw err;
  }

  const response = await fetchImpl(`${HIBP_CORE_BASE}/breach/${encodeURIComponent(clean)}`, {
    headers: { 'User-Agent': getUserAgent() },
  });

  if (response.status === 404) {
    const err = new Error(`Breach "${clean}" not found.`);
    err.statusCode = 404;
    throw err;
  }
  if (!response.ok) {
    const err = new Error(`HIBP single breach returned HTTP ${response.status}`);
    err.statusCode = response.status;
    throw err;
  }

  return response.json();
}

export async function fetchLatestBreach(fetchImpl = fetch) {
  const response = await fetchImpl(`${HIBP_CORE_BASE}/latestBreach`, {
    headers: { 'User-Agent': getUserAgent() },
  });

  if (!response.ok) {
    const err = new Error(`HIBP latestBreach returned HTTP ${response.status}`);
    err.statusCode = response.status;
    throw err;
  }

  return response.json();
}

export async function fetchDataClassDescriptions(fetchImpl = fetch) {
  const response = await fetchImpl(`${HIBP_CORE_BASE}/dataClasses/descriptions`, {
    headers: { 'User-Agent': getUserAgent() },
  });

  if (!response.ok) {
    const err = new Error(`HIBP dataClasses/descriptions returned HTTP ${response.status}`);
    err.statusCode = response.status;
    throw err;
  }

  return response.json();
}

export function getDemoFallbackCatalog() {
  return DEMO_BREACHES_POOL;
}

async function buildKeylessEmailAnalysis(email, fetchImpl) {
  const normalized = email.trim().toLowerCase();
  const domain = normalized.split('@')[1] || '';

  let domainBreaches = [];
  if (isValidDomain(domain)) {
    try {
      const domainResult = await fetchDomainBreaches(domain, fetchImpl);
      domainBreaches = domainResult.breaches || [];
    } catch {
      domainBreaches = [];
    }
  }

  if (normalized.startsWith('safe') || normalized.startsWith('clean')) {
    return {
      email: normalized,
      mode: 'demo',
      breaches: [],
      pastes: [],
      domainBreaches,
      ...calculateRiskScore([], []),
      notice:
        'No HIBP subscription key is configured. Showing keyless domain check + clean simulation. Use any @hibp-integration-tests.com address for live HIBP Test API results.',
    };
  }

  if (domainBreaches.length > 0) {
    return {
      email: normalized,
      mode: 'domain-live',
      breaches: domainBreaches,
      pastes: [],
      domainBreaches,
      ...calculateRiskScore(domainBreaches, []),
      notice: `No paid HIBP key is set, so individual inbox lookup is unavailable — however, HIBP's free public API confirms ${domainBreaches.length} live breach(es) against the domain "${domain}".`,
    };
  }

  const digest = crypto.createHash('sha256').update(normalized).digest();
  const count = (digest[0] % 3) + 1;
  const breaches = [];
  for (let i = 0; i < count; i += 1) {
    const candidate = DEMO_BREACHES_POOL[(digest[i + 1] + i) % DEMO_BREACHES_POOL.length];
    if (!breaches.some((b) => b.Name === candidate.Name)) {
      breaches.push(candidate);
    }
  }

  return {
    email: normalized,
    mode: 'demo',
    breaches,
    pastes: [],
    domainBreaches: [],
    ...calculateRiskScore(breaches, []),
    notice:
      'Individual email search requires a paid HIBP v3 API key (showing simulated Demo Mode). Try any @hibp-integration-tests.com preset for live HIBP Test API responses, or use Domain Check & Password Check for 100% live keyless queries.',
  };
}

export async function checkEmailBreaches(email, { apiKey, fetchImpl = fetch } = {}) {
  const normalized = String(email || '').trim().toLowerCase();
  if (!isValidEmail(normalized)) {
    const err = new Error('Please enter a valid email address.');
    err.statusCode = 400;
    throw err;
  }

  const userKey = String(apiKey || process.env.HIBP_API_KEY || '').trim();
  const isTestAccount = normalized.endsWith(TEST_EMAIL_DOMAIN);
  const effectiveKey = userKey || (isTestAccount ? HIBP_TEST_API_KEY : '');

  if (!effectiveKey) {
    return buildKeylessEmailAnalysis(normalized, fetchImpl);
  }

  const isUsingTestKey = effectiveKey === HIBP_TEST_API_KEY;
  const headers = {
    'hibp-api-key': effectiveKey,
    'user-agent': getUserAgent(),
  };

  const encodedEmail = encodeURIComponent(normalized);
  const breachResp = await fetchImpl(
    `${HIBP_CORE_BASE}/breachedaccount/${encodedEmail}?truncateResponse=false`,
    { headers }
  );

  if (breachResp.status === 401) {
    const err = new Error('Invalid HIBP API key (HTTP 401 Unauthorized). Check your subscription key.');
    err.statusCode = 401;
    throw err;
  }
  if (breachResp.status === 403) {
    const err = new Error('HIBP API rejected the request (HTTP 403 Forbidden). Verify User-Agent and key tier.');
    err.statusCode = 403;
    throw err;
  }
  if (breachResp.status === 429) {
    const retryAfter = breachResp.headers?.get?.('retry-after') || '2';
    const err = new Error(`HIBP rate limit reached. Please retry after ${retryAfter}s.`);
    err.statusCode = 429;
    err.retryAfter = Number(retryAfter) || 2;
    throw err;
  }

  let breaches = [];
  if (breachResp.status === 200) {
    breaches = await breachResp.json();
  } else if (breachResp.status !== 404) {
    const err = new Error(`HIBP API error (HTTP ${breachResp.status})`);
    err.statusCode = 502;
    throw err;
  }

  let pastes = [];
  if (!isUsingTestKey) {
    try {
      const pasteResp = await fetchImpl(`${HIBP_CORE_BASE}/pasteaccount/${encodedEmail}`, { headers });
      if (pasteResp.status === 200) {
        pastes = await pasteResp.json();
      }
    } catch {
      pastes = [];
    }
  }

  return {
    email: normalized,
    mode: isUsingTestKey ? 'test-live' : 'live',
    breaches,
    pastes,
    domainBreaches: [],
    ...calculateRiskScore(breaches, pastes),
    notice: isUsingTestKey
      ? 'Live HIBP Integration Test response using official HIBP Test API key (00000000000000000000000000000000).'
      : null,
  };
}
