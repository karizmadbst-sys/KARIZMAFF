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

export interface FreeFireAccountResult {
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

export interface ProviderDiagnostic {
  providerId: string;
  code: string;
  message: string;
}

export interface AccountLookupResponse {
  ok: boolean;
  account?: FreeFireAccountResult;
  code?: 'INVALID_UID' | 'NOT_FOUND' | 'PROVIDER_UNAVAILABLE' | 'RATE_LIMITED';
  message?: string;
  attemptedProviders?: string[];
  diagnostics?: ProviderDiagnostic[];
  cached?: boolean;
}

export interface ProviderStatusInfo {
  id: string;
  label: string;
  configured: boolean;
  requiresRegion: boolean;
}

export interface AdminProviderStatusResponse {
  ok: boolean;
  providers: ProviderStatusInfo[];
  customProviderConfigured: boolean;
  globInfoEnabled: boolean;
}

export interface AdminProviderMetric {
  calls: number;
  successes: number;
  failures: number;
  lastUsedIso: string | null;
}

export interface AdminAdSenseConfig {
  enabled: boolean;
  clientId: string;
  topSlotId: string;
  resultSlotId: string;
}

export interface AdminSiteSettings {
  maintenanceMode: boolean;
  announcementEn: string;
  announcementAr: string;
  rateLimitPerMinute: number;
}

export interface AdminThemeConfig {
  accentColor: string;
  accentGlowColor: string;
  backgroundColor: string;
}

export interface AdminTextOverrides {
  brand: string;
  heroEyebrowEn: string;
  heroEyebrowAr: string;
  heroTitleEn: string;
  heroTitleAr: string;
  heroSubtitleEn: string;
  heroSubtitleAr: string;
  checkButtonEn: string;
  checkButtonAr: string;
  footerTextEn: string;
  footerTextAr: string;
}

export interface AdminSocialLinksConfig {
  enabled: boolean;
  instagramUrl: string;
  tiktokUrl: string;
}

export interface AdminOverviewResponse extends AdminProviderStatusResponse {
  adminEmail: string;
  startedAtIso: string;
  adsense: AdminAdSenseConfig;
  settings: AdminSiteSettings;
  theme: AdminThemeConfig;
  texts: AdminTextOverrides;
  socials: AdminSocialLinksConfig;
  stats: {
    totalRequests: number;
    uniqueVisitors: number;
    totalLookups: number;
    successfulLookups: number;
    notFoundLookups: number;
    rateLimitedLookups: number;
    failedLookups: number;
    topRegions: { region: string; count: number }[];
    providerMetrics: Record<string, AdminProviderMetric>;
    recentLookups: {
      atIso: string;
      region: string;
      status: 'ok' | 'not_found' | 'rate_limited' | 'error';
      uidMasked: string;
    }[];
    recentVisitors: {
      atIso: string;
      path: string;
      visitorHash: string;
    }[];
  };
}

export interface PublicSiteConfig {
  maintenanceMode: boolean;
  announcementEn: string;
  announcementAr: string;
  adsense: {
    enabled: boolean;
    clientId?: string;
    topSlotId?: string;
    resultSlotId?: string;
  };
  theme?: AdminThemeConfig;
  texts?: AdminTextOverrides;
  socials?: AdminSocialLinksConfig;
}

export interface AccountCheckRecord {
  id: string;
  ownerId: string;
  playerUid: string;
  nickname: string;
  level: number;
  region: string;
  createAtUnix: number;
  creationDateAvailable: boolean;
  providerName: string;
  checkedAtMs: number;
}

export interface SavedAccountRecord {
  id: string;
  ownerId: string;
  playerUid: string;
  nickname: string;
  level: number;
  region: string;
  createAtUnix: number;
  creationDateAvailable: boolean;
  providerName: string;
  note: string;
  savedAtMs: number;
  updatedAtMs: number;
}

export interface UserProfileRecord {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string;
  preferredLang: 'en' | 'ar';
}
