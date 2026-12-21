import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.resolve(__dirname, '../.admin-data');
const STATE_FILE = path.join(DATA_DIR, 'state.json');

export interface AdSenseConfig {
  enabled: boolean;
  clientId: string;
  topSlotId: string;
  resultSlotId: string;
}

export interface SiteSettings {
  maintenanceMode: boolean;
  announcementEn: string;
  announcementAr: string;
  rateLimitPerMinute: number;
}

export interface ProviderMetric {
  calls: number;
  successes: number;
  failures: number;
  lastUsedIso: string | null;
}

export interface LookupEvent {
  atIso: string;
  region: string;
  status: 'ok' | 'not_found' | 'rate_limited' | 'error';
  uidMasked: string;
}

export interface VisitorEvent {
  atIso: string;
  path: string;
  visitorHash: string;
}

export interface SiteThemeConfig {
  accentColor: string;
  accentGlowColor: string;
  backgroundColor: string;
}

export interface SiteTextOverrides {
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

export interface SocialLinksConfig {
  enabled: boolean;
  instagramUrl: string;
  tiktokUrl: string;
}

export const DEFAULT_THEME_CONFIG: SiteThemeConfig = {
  accentColor: '#9333ea',
  accentGlowColor: '#a855f7',
  backgroundColor: '#06050a',
};

export const DEFAULT_TEXT_OVERRIDES: SiteTextOverrides = {
  brand: '',
  heroEyebrowEn: '',
  heroEyebrowAr: '',
  heroTitleEn: '',
  heroTitleAr: '',
  heroSubtitleEn: '',
  heroSubtitleAr: '',
  checkButtonEn: '',
  checkButtonAr: '',
  footerTextEn: '',
  footerTextAr: '',
};

export const DEFAULT_SOCIAL_LINKS: SocialLinksConfig = {
  enabled: true,
  instagramUrl: '',
  tiktokUrl: '',
};

export interface AdminPersistedState {
  startedAtIso: string;
  adsense: AdSenseConfig;
  settings: SiteSettings;
  theme: SiteThemeConfig;
  texts: SiteTextOverrides;
  socials: SocialLinksConfig;
  stats: {
    totalRequests: number;
    uniqueVisitorHashes: string[];
    totalLookups: number;
    successfulLookups: number;
    notFoundLookups: number;
    rateLimitedLookups: number;
    failedLookups: number;
    regionCounts: Record<string, number>;
    providerMetrics: Record<string, ProviderMetric>;
    recentLookups: LookupEvent[];
    recentVisitors: VisitorEvent[];
  };
}

function createDefaultState(): AdminPersistedState {
  return {
    startedAtIso: new Date().toISOString(),
    adsense: {
      enabled: false,
      clientId: '',
      topSlotId: '',
      resultSlotId: '',
    },
    settings: {
      maintenanceMode: false,
      announcementEn: '',
      announcementAr: '',
      rateLimitPerMinute: 30,
    },
    theme: { ...DEFAULT_THEME_CONFIG },
    texts: { ...DEFAULT_TEXT_OVERRIDES },
    socials: { ...DEFAULT_SOCIAL_LINKS },
    stats: {
      totalRequests: 0,
      uniqueVisitorHashes: [],
      totalLookups: 0,
      successfulLookups: 0,
      notFoundLookups: 0,
      rateLimitedLookups: 0,
      failedLookups: 0,
      regionCounts: {},
      providerMetrics: {},
      recentLookups: [],
      recentVisitors: [],
    },
  };
}

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;
const INSTAGRAM_HOSTS = new Set(['instagram.com', 'www.instagram.com']);
const TIKTOK_HOSTS = new Set(['tiktok.com', 'www.tiktok.com', 'm.tiktok.com', 'vm.tiktok.com']);

function sanitizeText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.replace(/\s+/g, ' ').trim().slice(0, maxLen);
}

function sanitizeSocialUrl(raw: unknown, allowedHosts: Set<string>): string | null {
  if (typeof raw !== 'string') return '';
  let trimmed = raw.trim();
  if (!trimmed) return '';
  if (!/^https?:\/\//i.test(trimmed)) {
    trimmed = `https://${trimmed}`;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    const host = parsed.hostname.toLowerCase();
    if (!allowedHosts.has(host)) return null;
    parsed.protocol = 'https:';
    const normalized = parsed.toString();
    if (normalized.length > 260) return null;
    return normalized;
  } catch {
    return null;
  }
}

let state: AdminPersistedState = loadState();
let persistTimer: ReturnType<typeof setTimeout> | null = null;

function loadState(): AdminPersistedState {
  const defaults = createDefaultState();
  try {
    if (!fs.existsSync(STATE_FILE)) return defaults;
    const raw = fs.readFileSync(STATE_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<AdminPersistedState>;
    return {
      startedAtIso:
        typeof parsed.startedAtIso === 'string' ? parsed.startedAtIso : defaults.startedAtIso,
      adsense: {
        enabled: Boolean(parsed.adsense?.enabled),
        clientId:
          typeof parsed.adsense?.clientId === 'string' ? parsed.adsense.clientId.slice(0, 40) : '',
        topSlotId:
          typeof parsed.adsense?.topSlotId === 'string' ? parsed.adsense.topSlotId.slice(0, 24) : '',
        resultSlotId:
          typeof parsed.adsense?.resultSlotId === 'string'
            ? parsed.adsense.resultSlotId.slice(0, 24)
            : '',
      },
      settings: {
        maintenanceMode: Boolean(parsed.settings?.maintenanceMode),
        announcementEn:
          typeof parsed.settings?.announcementEn === 'string'
            ? parsed.settings.announcementEn.slice(0, 240)
            : '',
        announcementAr:
          typeof parsed.settings?.announcementAr === 'string'
            ? parsed.settings.announcementAr.slice(0, 240)
            : '',
        rateLimitPerMinute:
          typeof parsed.settings?.rateLimitPerMinute === 'number' &&
          Number.isFinite(parsed.settings.rateLimitPerMinute)
            ? Math.min(120, Math.max(5, Math.floor(parsed.settings.rateLimitPerMinute)))
            : 30,
      },
      theme: {
        accentColor:
          typeof parsed.theme?.accentColor === 'string' && HEX_COLOR_RE.test(parsed.theme.accentColor)
            ? parsed.theme.accentColor.toLowerCase()
            : DEFAULT_THEME_CONFIG.accentColor,
        accentGlowColor:
          typeof parsed.theme?.accentGlowColor === 'string' && HEX_COLOR_RE.test(parsed.theme.accentGlowColor)
            ? parsed.theme.accentGlowColor.toLowerCase()
            : DEFAULT_THEME_CONFIG.accentGlowColor,
        backgroundColor:
          typeof parsed.theme?.backgroundColor === 'string' && HEX_COLOR_RE.test(parsed.theme.backgroundColor)
            ? parsed.theme.backgroundColor.toLowerCase()
            : DEFAULT_THEME_CONFIG.backgroundColor,
      },
      texts: {
        brand: sanitizeText(parsed.texts?.brand, 40),
        heroEyebrowEn: sanitizeText(parsed.texts?.heroEyebrowEn, 60),
        heroEyebrowAr: sanitizeText(parsed.texts?.heroEyebrowAr, 60),
        heroTitleEn: sanitizeText(parsed.texts?.heroTitleEn, 120),
        heroTitleAr: sanitizeText(parsed.texts?.heroTitleAr, 120),
        heroSubtitleEn: sanitizeText(parsed.texts?.heroSubtitleEn, 240),
        heroSubtitleAr: sanitizeText(parsed.texts?.heroSubtitleAr, 240),
        checkButtonEn: sanitizeText(parsed.texts?.checkButtonEn, 40),
        checkButtonAr: sanitizeText(parsed.texts?.checkButtonAr, 40),
        footerTextEn: sanitizeText(parsed.texts?.footerTextEn, 180),
        footerTextAr: sanitizeText(parsed.texts?.footerTextAr, 180),
      },
      socials: {
        enabled: parsed.socials?.enabled !== false,
        instagramUrl: sanitizeSocialUrl(parsed.socials?.instagramUrl, INSTAGRAM_HOSTS) || '',
        tiktokUrl: sanitizeSocialUrl(parsed.socials?.tiktokUrl, TIKTOK_HOSTS) || '',
      },
      stats: {
        totalRequests: Number(parsed.stats?.totalRequests) || 0,
        uniqueVisitorHashes: Array.isArray(parsed.stats?.uniqueVisitorHashes)
          ? parsed.stats.uniqueVisitorHashes.slice(-500)
          : [],
        totalLookups: Number(parsed.stats?.totalLookups) || 0,
        successfulLookups: Number(parsed.stats?.successfulLookups) || 0,
        notFoundLookups: Number(parsed.stats?.notFoundLookups) || 0,
        rateLimitedLookups: Number(parsed.stats?.rateLimitedLookups) || 0,
        failedLookups: Number(parsed.stats?.failedLookups) || 0,
        regionCounts:
          parsed.stats?.regionCounts && typeof parsed.stats.regionCounts === 'object'
            ? parsed.stats.regionCounts
            : {},
        providerMetrics:
          parsed.stats?.providerMetrics && typeof parsed.stats.providerMetrics === 'object'
            ? parsed.stats.providerMetrics
            : {},
        recentLookups: Array.isArray(parsed.stats?.recentLookups)
          ? parsed.stats.recentLookups.slice(0, 25)
          : [],
        recentVisitors: Array.isArray(parsed.stats?.recentVisitors)
          ? parsed.stats.recentVisitors.slice(0, 25)
          : [],
      },
    };
  } catch {
    return defaults;
  }
}

function schedulePersist(): void {
  if (persistTimer) return;
  persistTimer = setTimeout(() => {
    persistTimer = null;
    try {
      fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });
      const tmpFile = `${STATE_FILE}.tmp`;
      fs.writeFileSync(tmpFile, JSON.stringify(state), { encoding: 'utf8', mode: 0o600 });
      fs.renameSync(tmpFile, STATE_FILE);
    } catch {
      // Ignore write failures on read-only containers; keep in-memory state working
    }
  }, 800);
  persistTimer.unref();
}

function hashVisitorKey(rawKey: string): string {
  return crypto.createHash('sha256').update(rawKey).digest('hex').slice(0, 12);
}

function maskUid(uid: string): string {
  if (uid.length <= 4) return '****';
  return `${uid.slice(0, 2)}***${uid.slice(-2)}`;
}

export function getRateLimitMaxPerMinute(): number {
  return state.settings.rateLimitPerMinute;
}

export function getPublicSiteConfig() {
  return {
    maintenanceMode: state.settings.maintenanceMode,
    announcementEn: state.settings.announcementEn,
    announcementAr: state.settings.announcementAr,
    adsense: state.adsense.enabled && state.adsense.clientId
      ? {
          enabled: true,
          clientId: state.adsense.clientId,
          topSlotId: state.adsense.topSlotId,
          resultSlotId: state.adsense.resultSlotId,
        }
      : { enabled: false },
    theme: { ...state.theme },
    texts: { ...state.texts },
    socials: state.socials.enabled
      ? {
          enabled: true,
          instagramUrl: state.socials.instagramUrl,
          tiktokUrl: state.socials.tiktokUrl,
        }
      : {
          enabled: false,
          instagramUrl: '',
          tiktokUrl: '',
        },
  };
}

export function recordVisitorActivity(clientKey: string, reqPath: string): void {
  const safePath = reqPath.slice(0, 80);
  const hash = hashVisitorKey(clientKey);
  state.stats.totalRequests += 1;
  if (!state.stats.uniqueVisitorHashes.includes(hash)) {
    state.stats.uniqueVisitorHashes.push(hash);
    if (state.stats.uniqueVisitorHashes.length > 500) {
      state.stats.uniqueVisitorHashes = state.stats.uniqueVisitorHashes.slice(-500);
    }
  }
  state.stats.recentVisitors.unshift({
    atIso: new Date().toISOString(),
    path: safePath,
    visitorHash: hash,
  });
  if (state.stats.recentVisitors.length > 25) {
    state.stats.recentVisitors.length = 25;
  }
  schedulePersist();
}

export function recordLookupOutcome(params: {
  uid: string;
  region: string;
  status: 'ok' | 'not_found' | 'rate_limited' | 'error';
  attemptedProviders?: string[];
  succeededProvider?: string;
}): void {
  const nowIso = new Date().toISOString();
  state.stats.totalLookups += 1;
  if (params.status === 'ok') state.stats.successfulLookups += 1;
  else if (params.status === 'not_found') state.stats.notFoundLookups += 1;
  else if (params.status === 'rate_limited') state.stats.rateLimitedLookups += 1;
  else state.stats.failedLookups += 1;

  const reg = params.region.toUpperCase().slice(0, 16) || 'AUTO';
  state.stats.regionCounts[reg] = (state.stats.regionCounts[reg] || 0) + 1;

  if (Array.isArray(params.attemptedProviders)) {
    for (const pid of params.attemptedProviders) {
      const existing = state.stats.providerMetrics[pid] || {
        calls: 0,
        successes: 0,
        failures: 0,
        lastUsedIso: null,
      };
      existing.calls += 1;
      existing.lastUsedIso = nowIso;
      if (params.succeededProvider === pid && params.status === 'ok') {
        existing.successes += 1;
      } else {
        existing.failures += 1;
      }
      state.stats.providerMetrics[pid] = existing;
    }
  }

  state.stats.recentLookups.unshift({
    atIso: nowIso,
    region: reg,
    status: params.status,
    uidMasked: maskUid(params.uid),
  });
  if (state.stats.recentLookups.length > 25) {
    state.stats.recentLookups.length = 25;
  }
  schedulePersist();
}

export function getAdminSnapshot() {
  const topRegions = Object.entries(state.stats.regionCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([region, count]) => ({ region, count }));

  return {
    startedAtIso: state.startedAtIso,
    adsense: { ...state.adsense },
    settings: { ...state.settings },
    theme: { ...state.theme },
    texts: { ...state.texts },
    socials: { ...state.socials },
    stats: {
      totalRequests: state.stats.totalRequests,
      uniqueVisitors: state.stats.uniqueVisitorHashes.length,
      totalLookups: state.stats.totalLookups,
      successfulLookups: state.stats.successfulLookups,
      notFoundLookups: state.stats.notFoundLookups,
      rateLimitedLookups: state.stats.rateLimitedLookups,
      failedLookups: state.stats.failedLookups,
      topRegions,
      providerMetrics: { ...state.stats.providerMetrics },
      recentLookups: state.stats.recentLookups.slice(0, 20),
      recentVisitors: state.stats.recentVisitors.slice(0, 20),
    },
  };
}

export function updateAdSenseConfig(
  input: unknown,
): { ok: true; adsense: AdSenseConfig } | { ok: false; message: string } {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { ok: false, message: 'Invalid AdSense configuration payload.' };
  }
  const rec = input as Record<string, unknown>;
  const enabled = Boolean(rec.enabled);
  const clientId = typeof rec.clientId === 'string' ? rec.clientId.trim() : '';
  const topSlotId = typeof rec.topSlotId === 'string' ? rec.topSlotId.trim() : '';
  const resultSlotId = typeof rec.resultSlotId === 'string' ? rec.resultSlotId.trim() : '';

  if (clientId && !/^ca-pub-\d{10,20}$/.test(clientId)) {
    return { ok: false, message: 'AdSense Client ID must match ca-pub-XXXXXXXXXXXX.' };
  }
  if (topSlotId && !/^\d{5,20}$/.test(topSlotId)) {
    return { ok: false, message: 'Top Ad Slot ID must contain digits only.' };
  }
  if (resultSlotId && !/^\d{5,20}$/.test(resultSlotId)) {
    return { ok: false, message: 'Result Ad Slot ID must contain digits only.' };
  }
  if (enabled && !clientId) {
    return { ok: false, message: 'Enter a valid AdSense Client ID before enabling ads.' };
  }

  state.adsense = { enabled, clientId, topSlotId, resultSlotId };
  schedulePersist();
  return { ok: true, adsense: { ...state.adsense } };
}

export function updateSiteSettings(
  input: unknown,
): { ok: true; settings: SiteSettings } | { ok: false; message: string } {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { ok: false, message: 'Invalid website settings payload.' };
  }
  const rec = input as Record<string, unknown>;
  const maintenanceMode = Boolean(rec.maintenanceMode);
  const announcementEn =
    typeof rec.announcementEn === 'string' ? rec.announcementEn.trim().slice(0, 240) : '';
  const announcementAr =
    typeof rec.announcementAr === 'string' ? rec.announcementAr.trim().slice(0, 240) : '';
  const rawRate = Number(rec.rateLimitPerMinute);
  if (!Number.isFinite(rawRate) || rawRate < 5 || rawRate > 120) {
    return { ok: false, message: 'Rate limit must be between 5 and 120 requests per minute.' };
  }
  state.settings = {
    maintenanceMode,
    announcementEn,
    announcementAr,
    rateLimitPerMinute: Math.floor(rawRate),
  };
  schedulePersist();
  return { ok: true, settings: { ...state.settings } };
}

export function updateThemeConfig(
  input: unknown,
): { ok: true; theme: SiteThemeConfig } | { ok: false; message: string } {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { ok: false, message: 'Invalid color settings payload.' };
  }
  const rec = input as Record<string, unknown>;
  const accentColor = typeof rec.accentColor === 'string' ? rec.accentColor.trim().toLowerCase() : '';
  const accentGlowColor =
    typeof rec.accentGlowColor === 'string' ? rec.accentGlowColor.trim().toLowerCase() : '';
  const backgroundColor =
    typeof rec.backgroundColor === 'string' ? rec.backgroundColor.trim().toLowerCase() : '';

  if (
    !HEX_COLOR_RE.test(accentColor) ||
    !HEX_COLOR_RE.test(accentGlowColor) ||
    !HEX_COLOR_RE.test(backgroundColor)
  ) {
    return { ok: false, message: 'All colors must be valid 6-digit hex values (e.g. #9333ea).' };
  }

  state.theme = { accentColor, accentGlowColor, backgroundColor };
  schedulePersist();
  return { ok: true, theme: { ...state.theme } };
}

export function updateTextOverrides(
  input: unknown,
): { ok: true; texts: SiteTextOverrides } | { ok: false; message: string } {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { ok: false, message: 'Invalid text settings payload.' };
  }
  const rec = input as Record<string, unknown>;
  state.texts = {
    brand: sanitizeText(rec.brand, 40),
    heroEyebrowEn: sanitizeText(rec.heroEyebrowEn, 60),
    heroEyebrowAr: sanitizeText(rec.heroEyebrowAr, 60),
    heroTitleEn: sanitizeText(rec.heroTitleEn, 120),
    heroTitleAr: sanitizeText(rec.heroTitleAr, 120),
    heroSubtitleEn: sanitizeText(rec.heroSubtitleEn, 240),
    heroSubtitleAr: sanitizeText(rec.heroSubtitleAr, 240),
    checkButtonEn: sanitizeText(rec.checkButtonEn, 40),
    checkButtonAr: sanitizeText(rec.checkButtonAr, 40),
    footerTextEn: sanitizeText(rec.footerTextEn, 180),
    footerTextAr: sanitizeText(rec.footerTextAr, 180),
  };
  schedulePersist();
  return { ok: true, texts: { ...state.texts } };
}

export function updateSocialLinks(
  input: unknown,
): { ok: true; socials: SocialLinksConfig } | { ok: false; message: string } {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { ok: false, message: 'Invalid social links payload.' };
  }
  const rec = input as Record<string, unknown>;
  const enabled = Boolean(rec.enabled);
  const instagramUrl = sanitizeSocialUrl(rec.instagramUrl, INSTAGRAM_HOSTS);
  const tiktokUrl = sanitizeSocialUrl(rec.tiktokUrl, TIKTOK_HOSTS);

  if (instagramUrl === null) {
    return {
      ok: false,
      message: 'Please enter a valid Instagram link (e.g. https://instagram.com/yourname).',
    };
  }
  if (tiktokUrl === null) {
    return {
      ok: false,
      message: 'Please enter a valid TikTok link (e.g. https://tiktok.com/@yourname).',
    };
  }

  state.socials = { enabled, instagramUrl, tiktokUrl };
  schedulePersist();
  return { ok: true, socials: { ...state.socials } };
}

export function resetLiveStats(): void {
  state.startedAtIso = new Date().toISOString();
  state.stats = {
    totalRequests: 0,
    uniqueVisitorHashes: [],
    totalLookups: 0,
    successfulLookups: 0,
    notFoundLookups: 0,
    rateLimitedLookups: 0,
    failedLookups: 0,
    regionCounts: {},
    providerMetrics: {},
    recentLookups: [],
    recentVisitors: [],
  };
  schedulePersist();
}
