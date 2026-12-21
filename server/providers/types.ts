export const SUPPORTED_REGIONS = [
  'AUTO',
  'ME',
  'EU',
  'IND',
  'BR',
  'SG',
  'US',
  'NA',
  'ID',
  'TH',
  'VN',
  'TW',
  'RU',
  'PK',
  'BD',
  'SAC',
  'CIS',
] as const;

export type RegionOption = (typeof SUPPORTED_REGIONS)[number];

export interface AccountAgeBreakdown {
  years: number;
  months: number;
  days: number;
  totalDays: number;
  createdAtUnix: number;
  createdAtIso: string;
}

export interface NormalizedFreeFireAccount {
  uid: string;
  nickname: string;
  level: number | null;
  region: string;
  createAtUnix: number | null;
  creationDateAvailable: boolean;
  age: AccountAgeBreakdown | null;
  lastLoginAtUnix: number | null;
  liked: number | null;
  exp: number | null;
  releaseVersion: string | null;
  signature: string | null;
  guildName: string | null;
  badgeCount: number | null;
  avatarUrl: string | null;
  bannerUrl: string | null;
  primeLevel: number | null;
  provider: string;
  fetchedAtIso: string;
}

export type ProviderErrorCode =
  | 'NOT_FOUND'
  | 'INVALID_RESPONSE'
  | 'TIMEOUT'
  | 'RATE_LIMITED'
  | 'PROVIDER_ERROR';

export interface ProviderAttemptResult {
  providerId: string;
  ok: boolean;
  account?: NormalizedFreeFireAccount;
  errorCode?: ProviderErrorCode;
  message?: string;
}

export interface FreeFireProvider {
  id: string;
  label: string;
  requiresRegion: boolean;
  isConfigured: () => boolean;
  fetchAccount: (uid: string, region: string) => Promise<ProviderAttemptResult>;
}
