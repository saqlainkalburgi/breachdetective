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
