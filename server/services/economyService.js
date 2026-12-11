import { getDatabaseStatus } from '../config/db.js';
import { EconomyCache } from '../models/EconomyCache.js';

const memoryEconomyCache = new Map();
const LIVE_CACHE_TTL_MS = 1000 * 60 * 30; // 30 minutes

async function getCachedValue(cacheKey) {
  if (getDatabaseStatus().connected) {
    const doc = await EconomyCache.findOne({ cacheKey }).lean();
    if (doc && doc.cachedAt && Date.now() - new Date(doc.cachedAt).getTime() < LIVE_CACHE_TTL_MS) {
      return doc.payload;
    }
    return null;
  }

  const entry = memoryEconomyCache.get(cacheKey);
  if (entry && Date.now() - entry.cachedAt < LIVE_CACHE_TTL_MS) {
    return entry.payload;
  }
  return null;
}

async function setCachedValue(cacheKey, source, payload) {
  const now = new Date();
  if (getDatabaseStatus().connected) {
    await EconomyCache.findOneAndUpdate(
      { cacheKey },
      { $set: { cacheKey, source, payload, cachedAt: now } },
      { upsert: true }
    );
    return;
  }
  memoryEconomyCache.set(cacheKey, { source, payload, cachedAt: Date.now() });
}

// Verified historical macroeconomic & cybercrime datasets (no invented figures)
export const DATA_SOURCES = [
  {
    id: 'fbi-ic3',
    organization: 'Federal Bureau of Investigation (FBI) — Internet Crime Complaint Center',
    reportName: '2020–2024 Internet Crime Reports',
    publicationDate: '2025-04',
    collectionPeriod: '2020–2024 (Calendar Years)',
    url: 'https://www.ic3.gov/',
    dataType: 'actual',
    notes:
      'Figures reflect complaints and adjusted financial losses voluntarily reported by victims to FBI IC3. Unreported incidents are not captured.',
  },
  {
    id: 'ftc-sentinel',
    organization: 'U.S. Federal Trade Commission (FTC)',
    reportName: 'Consumer Sentinel Network Data Book (2023 & 2024)',
    publicationDate: '2025-03',
    collectionPeriod: '2023–2024',
    url: 'https://www.ftc.gov/',
    dataType: 'actual',
    notes:
      'Covers consumer-reported fraud and IdentityTheft.gov reports in the United States.',
  },
  {
    id: 'ibm-codb',
    organization: 'IBM Security & Ponemon Institute',
    reportName: 'Cost of a Data Breach Report (2020–2024)',
    publicationDate: '2024-07',
    collectionPeriod: '2020–2024',
    url: 'https://www.ibm.com/reports/data-breach',
    dataType: 'estimated',
    notes:
      'Survey-based global average cost per data breach across sampled organizations (detection, escalation, notification, lost business, post-breach response).',
  },
  {
    id: 'csv-macro',
    organization: 'Cybersecurity Ventures',
    reportName: 'Global Cybercrime Damage Estimates (2023–2025)',
    publicationDate: '2024-11',
    collectionPeriod: '2023–2025 (Projected)',
    url: 'https://cybersecurityventures.com/',
    dataType: 'projected',
    notes:
      'Macroeconomic projection combining direct theft, downtime, IP loss, remediation, and legal/regulatory costs. Not a ledger of confirmed payouts.',
  },
  {
    id: 'world-bank',
    organization: 'World Bank Open Data',
    reportName: 'World Development Indicators — GDP (Current US$, NY.GDP.MKTP.CD)',
    publicationDate: '2026-11',
    collectionPeriod: '2024–2025',
    url: 'https://data.worldbank.org/indicator/NY.GDP.MKTP.CD',
    dataType: 'actual',
    notes: 'Live nominal GDP pulled from api.worldbank.org (with verified 2024 fallback if offline).',
  },
  {
    id: 'cisa-kev',
    organization: 'Cybersecurity and Infrastructure Security Agency (CISA)',
    reportName: 'Known Exploited Vulnerabilities (KEV) Catalog',
    publicationDate: 'Live Feed',
    collectionPeriod: 'Continuous',
    url: 'https://www.cisa.gov/known-exploited-vulnerabilities-catalog',
    dataType: 'actual',
    notes: 'Live public JSON feed tracking actively exploited CVEs and known ransomware campaign usage.',
  },
  {
    id: 'nist-nvd',
    organization: 'National Institute of Standards and Technology (NIST)',
    reportName: 'National Vulnerability Database (NVD API 2.0)',
    publicationDate: 'Live Feed',
    collectionPeriod: 'Continuous',
    url: 'https://nvd.nist.gov/developers',
    dataType: 'actual',
    notes: 'Live CVE corpus count. Optional NVD_API_KEY in .env raises rate limits.',
  },
  {
    id: 'owid-cyber',
    organization: 'Our World in Data',
    reportName: 'Technology, Internet Adoption & Economic Indicators',
    publicationDate: '2024',
    collectionPeriod: 'Historical Series',
    url: 'https://ourworldindata.org/',
    dataType: 'actual',
    notes: 'Reference datasets for macroeconomic and digital adoption context.',
  },
  {
    id: 'urlhaus-otx-radar',
    organization: 'abuse.ch URLhaus / AlienVault OTX / Cloudflare Radar',
    reportName: 'Live Malware URLs, Threat Pulses & Internet Layer-7 Telemetry',
    publicationDate: 'Live / Optional Key',
    collectionPeriod: 'Real-time when API key configured',
    url: 'https://urlhaus.abuse.ch/',
    dataType: 'actual',
    notes:
      'Optional free registration keys (URLHAUS_AUTH_KEY, OTX_API_KEY, CLOUDFLARE_RADAR_TOKEN) in .env enable live threat telemetry.',
  },
];

export const MAIN_KPIS = [
  {
    id: 'global-damage-estimate',
    title: 'Estimated Global Cybercrime Damage',
    valueDisplay: '$9.22T',
    numericValueUsd: 9.22e12,
    currency: 'USD',
    reportingYear: '2024 (2025 proj: $10.50T)',
    source: 'Cybersecurity Ventures',
    sourceId: 'csv-macro',
    lastUpdated: '2024-11',
    classification: 'estimated',
    explanation:
      'Broad macroeconomic estimate covering direct losses, productivity loss, downtime, IP theft, forensics, and recovery. Not confirmed actual victim payouts.',
  },
  {
    id: 'reported-ic3-losses',
    title: 'Reported Cybercrime Losses (FBI IC3)',
    valueDisplay: '$16.60B',
    numericValueUsd: 16.6e9,
    currency: 'USD',
    reportingYear: '2024',
    source: 'FBI IC3 2024 Internet Crime Report',
    sourceId: 'fbi-ic3',
    lastUpdated: '2025-04',
    classification: 'actual',
    explanation:
      'Confirmed victim-reported financial losses across 859,532 complaints filed with the FBI IC3 in 2024 (+33% vs 2023).',
  },
  {
    id: 'ransomware-impact',
    title: 'Ransomware Direct Reported Losses',
    valueDisplay: '$59.6M',
    numericValueUsd: 59.6e6,
    currency: 'USD',
    reportingYear: '2023 ($12.5M direct in 2024)',
    source: 'FBI IC3 Annual Reports',
    sourceId: 'fbi-ic3',
    lastUpdated: '2025-04',
    classification: 'actual',
    explanation:
      'Direct adjusted ransom losses reported to IC3 (2,825 complaints in 2023; +9% critical infra complaints in 2024). Excludes downtime & remediation; FBI notes ~20% reporting rate.',
  },
  {
    id: 'phishing-fraud-losses',
    title: 'Phishing & Online Fraud Losses',
    valueDisplay: '$8.82B',
    numericValueUsd: 8.815e9,
    currency: 'USD',
    reportingYear: '2024',
    source: 'FBI IC3 2024 Report (Fraud Categories)',
    sourceId: 'fbi-ic3',
    lastUpdated: '2025-04',
    classification: 'actual',
    explanation:
      'Combined 2024 IC3 reported losses for Investment Fraud ($6.57B), Tech Support Scams ($1.46B), and Non-Payment/Non-Delivery ($785M); Phishing led volume with 193,407 complaints.',
  },
  {
    id: 'data-breach-impact',
    title: 'Data Breach Average Cost',
    valueDisplay: '$4.88M',
    numericValueUsd: 4.88e6,
    currency: 'USD',
    reportingYear: '2024',
    source: 'IBM Cost of a Data Breach Report 2024',
    sourceId: 'ibm-codb',
    lastUpdated: '2024-07',
    classification: 'estimated',
    explanation:
      'Global average total cost per organizational data breach (+10% YoY from $4.45M in 2023). Separately, FBI IC3 logged $1.45B in Personal Data Breach complaints in 2024.',
  },
  {
    id: 'annual-growth-rate',
    title: 'Annual Loss & Damage Growth',
    valueDisplay: '+33.0%',
    numericValueUsd: 33.0,
    currency: 'USD YoY %',
    reportingYear: '2023 → 2024',
    source: 'FBI IC3 YoY (Macro proj: ~15% CAGR)',
    sourceId: 'fbi-ic3',
    lastUpdated: '2025-04',
    classification: 'actual',
    explanation:
      'Confirmed FBI IC3 reported losses grew 33% YoY ($12.5B in 2023 to $16.6B in 2024). Macro projections estimated ~15% CAGR through 2025 before tapering.',
  },
];

// Annual historical series (2020-2024)
export const ANNUAL_TRENDS = [
  {
    year: 2020,
    ic3ReportedLossBillions: 4.2,
    ic3Complaints: 791790,
    ibmAvgBreachMillions: 3.86,
    macroEstimateTrillions: null,
    dataType: 'actual',
    source: 'FBI IC3 & IBM',
  },
  {
    year: 2021,
    ic3ReportedLossBillions: 6.9,
    ic3Complaints: 847376,
    ibmAvgBreachMillions: 4.24,
    macroEstimateTrillions: null,
    dataType: 'actual',
    source: 'FBI IC3 & IBM',
  },
  {
    year: 2022,
    ic3ReportedLossBillions: 10.3,
    ic3Complaints: 800944,
    ibmAvgBreachMillions: 4.35,
    macroEstimateTrillions: null,
    dataType: 'actual',
    source: 'FBI IC3 & IBM',
  },
  {
    year: 2023,
    ic3ReportedLossBillions: 12.5,
    ic3Complaints: 880418,
    ibmAvgBreachMillions: 4.45,
    macroEstimateTrillions: 8.0,
    dataType: 'mixed',
    source: 'FBI IC3, IBM & Cybersecurity Ventures',
  },
  {
    year: 2024,
    ic3ReportedLossBillions: 16.6,
    ic3Complaints: 859532,
    ibmAvgBreachMillions: 4.88,
    macroEstimateTrillions: 9.22,
    dataType: 'mixed',
    source: 'FBI IC3, IBM & Cybersecurity Ventures',
  },
];

// All 8 requested categories with strictly verified figures (null => "Data unavailable")
export const CATEGORY_SERIES = [
  {
    id: 'ransomware',
    name: 'Ransomware',
    unit: 'USD Millions (Reported Direct Losses)',
    source: 'FBI IC3 Annual Reports',
    sourceId: 'fbi-ic3',
    dataType: 'actual',
    note: 'Direct reported ransom payouts only; excludes downtime and recovery costs.',
    records: [
      { year: 2022, lossMillions: 34.3, complaints: 2385 },
      { year: 2023, lossMillions: 59.6, complaints: 2825 },
      { year: 2024, lossMillions: 12.5, complaints: null },
    ],
  },
  {
    id: 'phishing',
    name: 'Phishing',
    unit: 'USD Millions & Reported Complaints',
    source: 'FBI IC3 Annual Reports',
    sourceId: 'fbi-ic3',
    dataType: 'actual',
    note: 'Phishing/Spoofing was #1 by complaint volume in 2022 (300,497) and 2024 (193,407). Standalone 2023/2024 USD loss totals were not itemized separately in summary.',
    records: [
      { year: 2022, lossMillions: 52.0, complaints: 300497 },
      { year: 2023, lossMillions: null, complaints: null },
      { year: 2024, lossMillions: null, complaints: 193407 },
    ],
  },
  {
    id: 'bec',
    name: 'Business Email Compromise',
    unit: 'USD Millions (Adjusted Losses)',
    source: 'FBI IC3 Annual Reports',
    sourceId: 'fbi-ic3',
    dataType: 'actual',
    note: 'BEC consistently ranks among the highest-loss enterprise fraud vectors.',
    records: [
      { year: 2022, lossMillions: 2740, complaints: 21832 },
      { year: 2023, lossMillions: 2900, complaints: 21489 },
      { year: 2024, lossMillions: 2770, complaints: 21442 },
    ],
  },
  {
    id: 'identity-theft',
    name: 'Identity Theft',
    unit: 'Reports Submitted (IdentityTheft.gov)',
    source: 'FTC Consumer Sentinel Data Book',
    sourceId: 'ftc-sentinel',
    dataType: 'actual',
    note: 'FTC tracks Identity Theft primarily by report volume (1.1M+ reports in 2024); standalone USD loss is not separately published.',
    records: [
      { year: 2022, lossMillions: null, complaints: null },
      { year: 2023, lossMillions: null, complaints: null },
      { year: 2024, lossMillions: null, complaints: 1100000 },
    ],
  },
  {
    id: 'financial-fraud',
    name: 'Financial Fraud',
    unit: 'USD Millions (Investment & Tech Support Fraud)',
    source: 'FBI IC3 Annual Reports',
    sourceId: 'fbi-ic3',
    dataType: 'actual',
    note: 'Reflects FBI IC3 Investment Fraud (2022–2023) and Investment Fraud ($6.57B) + Tech Support ($1.46B) in 2024.',
    records: [
      { year: 2022, lossMillions: 3310, complaints: null },
      { year: 2023, lossMillions: 4570, complaints: null },
      { year: 2024, lossMillions: 8030, complaints: 47919 },
    ],
  },
  {
    id: 'data-breaches',
    name: 'Data Breaches',
    unit: 'USD Millions (Avg Breach Cost / IC3 Personal Breach)',
    source: 'IBM Cost of a Data Breach & FBI IC3',
    sourceId: 'ibm-codb',
    dataType: 'estimated',
    note: 'Average cost per organizational breach (IBM): $4.35M (2022), $4.45M (2023), $4.88M (2024). FBI IC3 logged $1,453M in 2024 Personal Data Breach losses.',
    records: [
      { year: 2022, lossMillions: 4.35, complaints: null },
      { year: 2023, lossMillions: 4.45, complaints: null },
      { year: 2024, lossMillions: 4.88, complaints: 64882 },
    ],
  },
  {
    id: 'malware',
    name: 'Malware',
    unit: 'USD Losses Unavailable (Live CVE/Feed Telemetry)',
    source: 'CISA KEV / NIST NVD / URLhaus',
    sourceId: 'cisa-kev',
    dataType: 'actual',
    note: 'Standalone annual global USD malware losses are not separately published by FBI IC3. See Live Threat Feeds below for active CVEs and malware indicators.',
    records: [
      { year: 2022, lossMillions: null, complaints: null },
      { year: 2023, lossMillions: null, complaints: null },
      { year: 2024, lossMillions: null, complaints: null },
    ],
  },
  {
    id: 'online-scams',
    name: 'Online Scams',
    unit: 'USD Millions (FTC Fraud Reports)',
    source: 'FTC Consumer Sentinel Data Book',
    sourceId: 'ftc-sentinel',
    dataType: 'actual',
    note: 'Aggregate consumer-reported fraud losses across online shopping, imposter, and investment scams logged in FTC Sentinel.',
    records: [
      { year: 2022, lossMillions: 9000, complaints: null },
      { year: 2023, lossMillions: 10000, complaints: 5400000 },
      { year: 2024, lossMillions: 12500, complaints: 6500000 },
    ],
  },
];

// Fallback World Bank 2024 nominal GDP (Current USD Trillions) if live API is unreachable
const FALLBACK_GDP_2024 = [
  { code: 'USA', country: 'United States', year: '2024', gdpTrillions: 29.3 },
  { code: 'CHN', country: 'China', year: '2024', gdpTrillions: 18.73 },
  { code: 'DEU', country: 'Germany', year: '2024', gdpTrillions: 4.69 },
  { code: 'JPN', country: 'Japan', year: '2024', gdpTrillions: 4.19 },
  { code: 'IND', country: 'India', year: '2024', gdpTrillions: 3.76 },
  { code: 'GBR', country: 'United Kingdom', year: '2024', gdpTrillions: 3.7 },
];

// Country Intelligence for World Map (strictly sourced from FBI IC3 + World Bank)
export const COUNTRY_INTELLIGENCE = [
  {
    code: 'USA',
    name: 'United States',
    lon: -98.5,
    lat: 39.8,
    reportedLossUsd: '$16.60B (2024)',
    reportedComplaints: '859,532 (2024 IC3 Total)',
    phishingActivity: '193,407 complaints (#1 vector, 2024)',
    ransomwareReports: '2,825 (2023); +9% critical infra (2024)',
    malwareActivity: 'Tracked via CISA KEV & NVD',
    source: 'FBI IC3 2024 Report',
  },
  {
    code: 'GBR',
    name: 'United Kingdom',
    lon: -2.0,
    lat: 54.0,
    reportedLossUsd: 'Data unavailable in IC3 summary',
    reportedComplaints: 'Top foreign IC3 filer (2024); ~1,000 crypto-nexus (2023)',
    phishingActivity: 'Data unavailable',
    ransomwareReports: 'Data unavailable',
    malwareActivity: 'Data unavailable',
    source: 'FBI IC3 International Reporting (2023–2024)',
  },
  {
    code: 'CAN',
    name: 'Canada',
    lon: -106.3,
    lat: 56.1,
    reportedLossUsd: 'Data unavailable in IC3 summary',
    reportedComplaints: 'Top foreign IC3 filer (2024); 1,200+ crypto-nexus (2023)',
    phishingActivity: 'Data unavailable',
    ransomwareReports: 'Data unavailable',
    malwareActivity: 'Data unavailable',
    source: 'FBI IC3 International Reporting (2023–2024)',
  },
  {
    code: 'IND',
    name: 'India',
    lon: 78.9,
    lat: 20.6,
    reportedLossUsd: 'Data unavailable in IC3 summary',
    reportedComplaints: 'Top foreign IC3 filer (2024); 840 crypto-nexus (2023)',
    phishingActivity: 'Data unavailable',
    ransomwareReports: 'Data unavailable',
    malwareActivity: 'Data unavailable',
    source: 'FBI IC3 International Reporting (2023–2024)',
  },
  {
    code: 'FRA',
    name: 'France',
    lon: 2.2,
    lat: 46.2,
    reportedLossUsd: 'Data unavailable in IC3 summary',
    reportedComplaints: 'Top 5 foreign IC3 filer (2024)',
    phishingActivity: 'Data unavailable',
    ransomwareReports: 'Data unavailable',
    malwareActivity: 'Data unavailable',
    source: 'FBI IC3 2024 Report',
  },
  {
    code: 'PHL',
    name: 'Philippines',
    lon: 121.8,
    lat: 12.9,
    reportedLossUsd: 'Data unavailable in IC3 summary',
    reportedComplaints: 'Top 5 foreign IC3 filer (2024)',
    phishingActivity: 'Data unavailable',
    ransomwareReports: 'Data unavailable',
    malwareActivity: 'Data unavailable',
    source: 'FBI IC3 2024 Report',
  },
  {
    code: 'DEU',
    name: 'Germany',
    lon: 10.4,
    lat: 51.2,
    reportedLossUsd: 'Data unavailable in IC3 summary',
    reportedComplaints: 'Top European IC3 filer (2023–2024)',
    phishingActivity: 'Data unavailable',
    ransomwareReports: 'Data unavailable',
    malwareActivity: 'Data unavailable',
    source: 'FBI IC3 International Reporting (2023–2024)',
  },
  {
    code: 'AUS',
    name: 'Australia',
    lon: 133.8,
    lat: -25.3,
    reportedLossUsd: 'Data unavailable in IC3 summary',
    reportedComplaints: 'Top tier foreign IC3 filer (2023–2024)',
    phishingActivity: 'Data unavailable',
    ransomwareReports: 'Data unavailable',
    malwareActivity: 'Data unavailable',
    source: 'FBI IC3 International Reporting (2023–2024)',
  },
  {
    code: 'CHN',
    name: 'China',
    lon: 104.2,
    lat: 35.9,
    reportedLossUsd: 'Data unavailable in IC3 summary',
    reportedComplaints: 'Data unavailable',
    phishingActivity: 'Data unavailable',
    ransomwareReports: 'Data unavailable',
    malwareActivity: 'Data unavailable',
    source: 'World Bank GDP Reference Only',
  },
  {
    code: 'JPN',
    name: 'Japan',
    lon: 138.2,
    lat: 36.2,
    reportedLossUsd: 'Data unavailable in IC3 summary',
    reportedComplaints: 'Data unavailable',
    phishingActivity: 'Data unavailable',
    ransomwareReports: 'Data unavailable',
    malwareActivity: 'Data unavailable',
    source: 'World Bank GDP Reference Only',
  },
];

export async function fetchWorldBankGdp(fetchImpl = fetch) {
  const cacheKey = 'worldbank_gdp_major';
  const cached = await getCachedValue(cacheKey);
  if (cached) return { source: 'cache', countries: cached };

  try {
    const res = await fetchImpl(
      'https://api.worldbank.org/v2/country/USA;CHN;DEU;JPN;IND;GBR/indicator/NY.GDP.MKTP.CD?format=json&mrv=2'
    );
    if (!res.ok) throw new Error(`World Bank HTTP ${res.status}`);
    const json = await res.json();
    const rows = Array.isArray(json?.[1]) ? json[1] : [];

    // Pick most recent non-null year per country (prefer 2024 for fair comparison with 2024 cybercrime estimate)
    const byCountry = new Map();
    for (const row of rows) {
      if (!row?.value) continue;
      const code = row.countryiso3code;
      const existing = byCountry.get(code);
      if (!existing || row.date === '2024' || (existing.year !== '2024' && row.date > existing.year)) {
        byCountry.set(code, {
          code,
          country: row.country?.value || code,
          year: row.date,
          gdpTrillions: Number((row.value / 1e12).toFixed(2)),
        });
      }
    }

    const countries = Array.from(byCountry.values()).sort(
      (a, b) => b.gdpTrillions - a.gdpTrillions
    );
    if (countries.length > 0) {
      await setCachedValue(cacheKey, 'world-bank-live', countries);
      return { source: 'world-bank-live', countries };
    }
  } catch {
    // Fallback below
  }

  return { source: 'verified-historical-fallback', countries: FALLBACK_GDP_2024 };
}

export async function fetchCisaKevSummary(fetchImpl = fetch) {
  const cacheKey = 'cisa_kev_summary';
  const cached = await getCachedValue(cacheKey);
  if (cached) return { source: 'cache', ...cached };

  try {
    const res = await fetchImpl(
      'https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json'
    );
    if (!res.ok) throw new Error(`CISA KEV HTTP ${res.status}`);
    const json = await res.json();
    const vulns = Array.isArray(json?.vulnerabilities) ? json.vulnerabilities : [];
    const ransomwareKnownCount = vulns.filter(
      (v) => v.knownRansomwareCampaignUse === 'Known'
    ).length;

    const recent = [...vulns]
      .sort((a, b) => String(b.dateAdded || '').localeCompare(String(a.dateAdded || '')))
      .slice(0, 6)
      .map((v) => ({
        cveID: v.cveID,
        vendorProject: v.vendorProject,
        product: v.product,
        dateAdded: v.dateAdded,
        knownRansomwareCampaignUse: v.knownRansomwareCampaignUse,
      }));

    const payload = {
      status: 'live',
      catalogVersion: json.catalogVersion,
      dateReleased: json.dateReleased,
      totalKevCount: json.count || vulns.length,
      ransomwareKnownCount,
      recent,
    };
    await setCachedValue(cacheKey, 'cisa-live', payload);
    return { source: 'cisa-live', ...payload };
  } catch (err) {
    return {
      source: 'unavailable',
      status: 'unavailable',
      error: err.message,
      totalKevCount: null,
      ransomwareKnownCount: null,
      recent: [],
    };
  }
}

export async function fetchNvdSummary(fetchImpl = fetch) {
  const cacheKey = 'nist_nvd_summary';
  const cached = await getCachedValue(cacheKey);
  if (cached) return { source: 'cache', ...cached };

  try {
    const headers = {};
    const apiKey = String(process.env.NVD_API_KEY || '').trim();
    if (apiKey) headers.apiKey = apiKey;

    const res = await fetchImpl(
      'https://services.nvd.nist.gov/rest/json/cves/2.0?resultsPerPage=1',
      { headers }
    );
    if (!res.ok) throw new Error(`NVD HTTP ${res.status}`);
    const json = await res.json();
    const payload = {
      status: 'live',
      totalResults: json.totalResults ?? null,
      timestamp: json.timestamp || new Date().toISOString(),
    };
    await setCachedValue(cacheKey, 'nvd-live', payload);
    return { source: 'nvd-live', ...payload };
  } catch (err) {
    return {
      source: 'unavailable',
      status: 'unavailable',
      error: err.message,
      totalResults: null,
    };
  }
}

export async function fetchOptionalFeedsStatus(fetchImpl = fetch) {
  const urlhausKey = String(process.env.URLHAUS_AUTH_KEY || '').trim();
  const otxKey = String(process.env.OTX_API_KEY || '').trim();
  const radarToken = String(process.env.CLOUDFLARE_RADAR_TOKEN || '').trim();

  const result = {
    urlhaus: { configured: Boolean(urlhausKey), status: urlhausKey ? 'pending' : 'key-required', recentCount: null },
    otx: { configured: Boolean(otxKey), status: otxKey ? 'pending' : 'key-required', pulsesCount: null },
    cloudflareRadar: {
      configured: Boolean(radarToken),
      status: radarToken ? 'pending' : 'key-required',
    },
  };

  if (urlhausKey) {
    try {
      const r = await fetchImpl('https://urlhaus-api.abuse.ch/v1/urls/recent/limit/10/', {
        headers: { 'Auth-Key': urlhausKey },
      });
      if (r.ok) {
        const d = await r.json();
        result.urlhaus = {
          configured: true,
          status: 'live',
          recentCount: Array.isArray(d.urls) ? d.urls.length : 0,
        };
      }
    } catch {
      result.urlhaus.status = 'unavailable';
    }
  }

  if (otxKey) {
    try {
      const r = await fetchImpl('https://otx.alienvault.com/api/v1/pulses/subscribed?limit=5', {
        headers: { 'X-OTX-API-KEY': otxKey },
      });
      if (r.ok) {
        const d = await r.json();
        result.otx = {
          configured: true,
          status: 'live',
          pulsesCount: d.count ?? (Array.isArray(d.results) ? d.results.length : 0),
        };
      }
    } catch {
      result.otx.status = 'unavailable';
    }
  }

  if (radarToken) {
    try {
      const r = await fetchImpl('https://api.cloudflare.com/client/v4/radar/attacks/layer7/summary/http_method', {
        headers: { Authorization: `Bearer ${radarToken}` },
      });
      if (r.ok) {
        result.cloudflareRadar.status = 'live';
      }
    } catch {
      result.cloudflareRadar.status = 'unavailable';
    }
  }

  return result;
}

export function calculateCategoryImpact({ categoryId, startYear, endYear }) {
  const category = CATEGORY_SERIES.find((c) => c.id === categoryId);
  if (!category) {
    const err = new Error('Invalid cybercrime category selected.');
    err.statusCode = 400;
    throw err;
  }

  const sYear = Number(startYear);
  const eYear = Number(endYear);
  if (!Number.isInteger(sYear) || !Number.isInteger(eYear) || sYear >= eYear) {
    const err = new Error('End year must be strictly greater than start year.');
    err.statusCode = 400;
    throw err;
  }

  const startRec = category.records.find((r) => r.year === sYear);
  const endRec = category.records.find((r) => r.year === eYear);
  if (!startRec || !endRec) {
    const err = new Error(`Data records not available for ${sYear} or ${eYear}.`);
    err.statusCode = 404;
    throw err;
  }

  if (startRec.lossMillions === null || endRec.lossMillions === null) {
    return {
      category: category.name,
      unit: category.unit,
      dataType: category.dataType,
      source: category.source,
      startYear: sYear,
      endYear: eYear,
      startValue: startRec.lossMillions,
      endValue: endRec.lossMillions,
      absoluteChange: null,
      percentChange: null,
      cagrPercent: null,
      available: false,
      message:
        'Verified USD loss figures are unavailable for one or both selected years in this category. No numbers have been fabricated.',
    };
  }

  const diff = Number((endRec.lossMillions - startRec.lossMillions).toFixed(2));
  const pct = Number((((endRec.lossMillions - startRec.lossMillions) / startRec.lossMillions) * 100).toFixed(2));
  const years = eYear - sYear;
  const cagr =
    years > 0
      ? Number((((endRec.lossMillions / startRec.lossMillions) ** (1 / years) - 1) * 100).toFixed(2))
      : pct;

  return {
    category: category.name,
    unit: category.unit,
    dataType: category.dataType,
    source: category.source,
    startYear: sYear,
    endYear: eYear,
    startValue: startRec.lossMillions,
    endValue: endRec.lossMillions,
    absoluteChange: diff,
    percentChange: pct,
    cagrPercent: cagr,
    available: true,
    message:
      category.dataType === 'actual'
        ? 'Calculated strictly from historical victim-reported financial losses (actual filings), not macro projections.'
        : 'Calculated from survey-based average cost estimates, not total global cash payouts.',
  };
}

export async function getFullEconomyOverview({ fetchImpl = fetch } = {}) {
  const [gdp, cisaKev, nvd, optionalFeeds] = await Promise.all([
    fetchWorldBankGdp(fetchImpl),
    fetchCisaKevSummary(fetchImpl),
    fetchNvdSummary(fetchImpl),
    fetchOptionalFeedsStatus(fetchImpl),
  ]);

  const gdpComparison = [
    ...gdp.countries.map((c) => ({
      label: c.country,
      code: c.code,
      valueTrillions: c.gdpTrillions,
      kind: 'GDP (Current US$)',
      year: c.year,
    })),
    {
      label: 'Global Cybercrime Damage (Est.)',
      code: 'CYBER_EST',
      valueTrillions: 9.22,
      kind: 'Estimated Economic Damage',
      year: '2024',
    },
  ].sort((a, b) => b.valueTrillions - a.valueTrillions);

  return {
    kpis: MAIN_KPIS,
    annualTrends: ANNUAL_TRENDS,
    categories: CATEGORY_SERIES,
    gdpComparison,
    gdpSource: gdp.source,
    countries: COUNTRY_INTELLIGENCE,
    liveFeeds: {
      cisaKev,
      nvd,
      optionalFeeds,
    },
    sources: DATA_SOURCES,
  };
}
