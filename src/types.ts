export type Severity = 'safe' | 'low' | 'medium' | 'high' | 'critical';
export type LookupMode = 'live' | 'test-live' | 'domain-live' | 'demo';

export interface BreachRecord {
  Name: string;
  Title: string;
  Domain: string;
  Industry?: string;
  BreachDate: string;
  AddedDate: string;
  ModifiedDate?: string;
  PwnCount: number;
  Description: string;
  LogoPath?: string;
  PasswordRisk?: string;
  DataClasses: string[];
  IsVerified: boolean;
  IsSensitive?: boolean;
}

export interface PasteRecord {
  Source: string;
  Id: string;
  Title: string | null;
  Date: string | null;
  EmailCount: number;
}

export interface RemediationStep {
  id: string;
  title: string;
  priority: 'critical' | 'high' | 'recommended';
  completed: boolean;
}

export interface PasswordStrengthMetrics {
  EasyToCrack: number;
  PlainText: number;
  StrongHash: number;
  Unknown: number;
}

export interface YearwisePoint {
  year: string;
  count: number;
}

export interface EmailCheckResult {
  email: string;
  provider?: string;
  mode: LookupMode;
  breaches: BreachRecord[];
  pastes: PasteRecord[];
  passwordStrength?: PasswordStrengthMetrics | null;
  yearwise?: YearwisePoint[];
  riskScore: number;
  severity: Severity;
  exposedClasses: string[];
  recommendations: RemediationStep[];
  notice: string | null;
}

export interface DomainCheckResult {
  domain: string;
  breaches: BreachRecord[];
  riskScore: number;
  severity: Severity;
  exposedClasses: string[];
  recommendations: RemediationStep[];
}

export interface XonMetrics {
  Breaches_Count: number;
  Breaches_Records: number;
  Pastes_Count: string;
  Pastes_Records: number;
  Last_Breach_Added: string;
}

export interface PulseItem {
  title: string;
  date: string;
  summary: string;
  url: string;
}

export interface WatchlistItem {
  _id: string;
  email: string;
  label: string;
  status: 'clean' | 'breached' | 'pending';
  breachCount: number;
  pasteCount: number;
  riskScore: number;
  severity: Severity;
  breachNames: string[];
  remediationSteps: RemediationStep[];
  mode: LookupMode;
  lastCheckedAt: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface ScanRecord {
  _id: string;
  scanType: 'email' | 'password' | 'domain';
  targetLabel: string;
  breachCount: number;
  pasteCount: number;
  pwnedOccurrences: number;
  riskScore: number;
  severity: Severity;
  mode: LookupMode;
  exposedClasses: string[];
  createdAt: string;
}

export interface HealthStatus {
  ok: boolean;
  service: string;
  provider?: string;
  stack: string;
  hasServerApiKey: boolean;
  database: {
    connected: boolean;
    engine: string;
    readyState: number;
    error: string | null;
  };
  timestamp: string;
}

export interface BreachesCatalogResponse {
  source: 'mongodb-cache' | 'xon-live' | 'offline-fallback';
  totalCatalogCount: number;
  totalPwnedRecords: number;
  filteredCount: number;
  dataClasses: string[];
  breaches: BreachRecord[];
}

export interface AuthUser {
  _id: string;
  firebaseUid?: string;
  email: string;
  name: string;
  picture?: string;
  provider: 'firebase-google' | 'demo-google';
}

export interface FirebaseClientConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  appId: string;
}

export interface AuthConfig {
  firebaseConfigured: boolean;
  firebaseConfig: FirebaseClientConfig | null;
}

export type DataClassification = 'actual' | 'estimated' | 'projected' | 'mixed';

export interface EconomyKpi {
  id: string;
  title: string;
  valueDisplay: string;
  numericValueUsd: number;
  currency: string;
  reportingYear: string;
  source: string;
  sourceId: string;
  lastUpdated: string;
  classification: DataClassification;
  explanation: string;
}

export interface AnnualTrendPoint {
  year: number;
  ic3ReportedLossBillions: number;
  ic3Complaints: number;
  ibmAvgBreachMillions: number;
  macroEstimateTrillions: number | null;
  dataType: DataClassification;
  source: string;
}

export interface CategoryYearRecord {
  year: number;
  lossMillions: number | null;
  complaints: number | null;
}

export interface EconomyCategory {
  id: string;
  name: string;
  unit: string;
  source: string;
  sourceId: string;
  dataType: DataClassification;
  note: string;
  records: CategoryYearRecord[];
}

export interface GdpComparisonItem {
  label: string;
  code: string;
  valueTrillions: number;
  kind: string;
  year: string;
}

export interface CountryIntel {
  code: string;
  name: string;
  lon: number;
  lat: number;
  reportedLossUsd: string;
  reportedComplaints: string;
  phishingActivity: string;
  ransomwareReports: string;
  malwareActivity: string;
  source: string;
}

export interface EconomySource {
  id: string;
  organization: string;
  reportName: string;
  publicationDate: string;
  collectionPeriod: string;
  url: string;
  dataType: DataClassification;
  notes: string;
}

export interface EconomyOverview {
  kpis: EconomyKpi[];
  annualTrends: AnnualTrendPoint[];
  categories: EconomyCategory[];
  gdpComparison: GdpComparisonItem[];
  gdpSource: string;
  countries: CountryIntel[];
  liveFeeds: {
    cisaKev: {
      source: string;
      status: string;
      catalogVersion?: string;
      dateReleased?: string;
      totalKevCount: number | null;
      ransomwareKnownCount: number | null;
      recent: Array<{
        cveID: string;
        vendorProject: string;
        product: string;
        dateAdded: string;
        knownRansomwareCampaignUse: string;
      }>;
    };
    nvd: {
      source: string;
      status: string;
      totalResults: number | null;
      timestamp?: string;
    };
    optionalFeeds: {
      urlhaus: { configured: boolean; status: string; recentCount: number | null };
      otx: { configured: boolean; status: string; pulsesCount: number | null };
      cloudflareRadar: { configured: boolean; status: string };
    };
  };
  sources: EconomySource[];
}

export interface EconomyCalculationResult {
  category: string;
  unit: string;
  dataType: DataClassification;
  source: string;
  startYear: number;
  endYear: number;
  startValue: number | null;
  endValue: number | null;
  absoluteChange: number | null;
  percentChange: number | null;
  cagrPercent: number | null;
  available: boolean;
  message: string;
}
