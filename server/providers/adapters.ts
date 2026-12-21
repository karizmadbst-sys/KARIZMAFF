import { normalizeProviderPayload } from './normalize.ts';
import type {
  FreeFireProvider,
  NormalizedFreeFireAccount,
  ProviderAttemptResult,
} from './types.ts';

const UPSTREAM_TIMEOUT_MS = 8500;
const AUTO_FALLBACK_REGIONS = ['ME', 'IND', 'BR', 'SG', 'US', 'EU', 'ID', 'TH', 'VN', 'BD', 'PK', 'TW', 'RU'];

function isPrivateHostname(hostname: string): boolean {
  const lower = hostname.toLowerCase().trim();
  if (
    lower === 'localhost' ||
    lower === '127.0.0.1' ||
    lower === '0.0.0.0' ||
    lower === '::1' ||
    lower === '169.254.169.254' ||
    lower.endsWith('.local') ||
    lower.endsWith('.internal')
  ) {
    return true;
  }
  const ipv4Match = lower.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4Match) {
    const a = Number(ipv4Match[1]);
    const b = Number(ipv4Match[2]);
    if (a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
  }
  return false;
}

function buildSafeCustomUrl(template: string, uid: string, region: string): string | null {
  try {
    const substituted = template
      .replaceAll('{uid}', encodeURIComponent(uid))
      .replaceAll('{region}', encodeURIComponent(region === 'AUTO' ? 'IND' : region));
    const parsed = new URL(substituted);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    if (isPrivateHostname(parsed.hostname)) return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

async function fetchJsonWithTimeout(
  url: string,
  headers: Record<string, string>,
  timeoutMs: number = UPSTREAM_TIMEOUT_MS,
): Promise<{ status: number; data: unknown }> {
  const response = await fetch(url, {
    method: 'GET',
    cache: 'no-store',
    headers: {
      Accept: 'application/json',
      'Cache-Control': 'no-cache',
      Pragma: 'no-cache',
      'User-Agent': 'KARIZMA-FF-CHECKER/1.0',
      ...headers,
    },
    signal: AbortSignal.timeout(timeoutMs),
  });
  let data: unknown = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }
  return { status: response.status, data };
}

function classifyHttpFailure(providerId: string, status: number): ProviderAttemptResult {
  if (status === 404) {
    return { providerId, ok: false, errorCode: 'NOT_FOUND', message: 'Account not found on provider.' };
  }
  if (status === 429) {
    return { providerId, ok: false, errorCode: 'RATE_LIMITED', message: 'Provider rate limit reached.' };
  }
  return { providerId, ok: false, errorCode: 'PROVIDER_ERROR', message: `Provider returned HTTP ${status}.` };
}

/**
 * 0. Primary Public Provider: AURA FFX Player Info API
 *    Endpoint: https://auraffxserverinfocheckerapi.onrender.com/api/player?uid={uid}&region={region}
 *    Directly supports Middle East (ME) and cross-region lookups without an API key,
 *    returning live profile data (level, likes, exact Unix createAt/lastLoginAt, signature, head_id).
 */
const AURAFFX_TIMEOUT_MS = 14000;

const auraffxProvider: FreeFireProvider = {
  id: 'auraffx-api',
  label: 'AURA FFX API (Primary · Live ME/Global)',
  requiresRegion: false,
  isConfigured: () => true,
  async fetchAccount(uid: string, region: string): Promise<ProviderAttemptResult> {
    const normalizedRegion = region && region !== 'AUTO' ? region.toUpperCase() : '';
    const params = new URLSearchParams({ uid });
    if (normalizedRegion) {
      params.set('region', normalizedRegion);
    }
    const url = `https://auraffxserverinfocheckerapi.onrender.com/api/player?${params.toString()}`;
    try {
      const { status, data } = await fetchJsonWithTimeout(url, {}, AURAFFX_TIMEOUT_MS);
      if (status === 429) {
        return classifyHttpFailure(this.id, status);
      }
      if (status === 400 || status === 404) {
        const record = data && typeof data === 'object' ? (data as Record<string, unknown>) : null;
        const msg =
          typeof record?.error === 'string' && record.error.trim()
            ? record.error.trim().slice(0, 160)
            : 'Account not found on AURA FFX API.';
        return { providerId: this.id, ok: false, errorCode: 'NOT_FOUND', message: msg };
      }
      if (status < 200 || status >= 300) {
        return classifyHttpFailure(this.id, status);
      }
      if (!data || typeof data !== 'object') {
        return {
          providerId: this.id,
          ok: false,
          errorCode: 'INVALID_RESPONSE',
          message: 'AURA FFX API did not return valid JSON.',
        };
      }
      const record = data as Record<string, unknown>;
      if (record.success === false) {
        const msg =
          typeof record.error === 'string' && record.error.trim()
            ? record.error.trim().slice(0, 160)
            : 'Account not found on AURA FFX API.';
        return { providerId: this.id, ok: false, errorCode: 'NOT_FOUND', message: msg };
      }
      const normalized = normalizeProviderPayload(data, uid, normalizedRegion || 'AUTO', this.id);
      if (!normalized) {
        return {
          providerId: this.id,
          ok: false,
          errorCode: 'INVALID_RESPONSE',
          message: 'AURA FFX API response did not match the requested UID.',
        };
      }
      return { providerId: this.id, ok: true, account: normalized };
    } catch (err) {
      const isTimeout = err instanceof Error && (err.name === 'TimeoutError' || err.name === 'AbortError');
      return {
        providerId: this.id,
        ok: false,
        errorCode: isTimeout ? 'TIMEOUT' : 'PROVIDER_ERROR',
        message: isTimeout ? 'AURA FFX API timed out.' : 'AURA FFX API is currently unreachable.',
      };
    }
  },
};

/**
 * 1. Fallback Public Provider: HubsGGx/freefire-apis
 *    Base URL: https://garenaow.freefirelikes.com
 *    Endpoint: /GetPlayer?uid={uid}&region=BR&images=true
 *    Requires NO API key, token, or FF_API_* env vars.
 *    Upstream only stocks BR lookup bots (ME/IND/etc. return ACCOUNTS_EMPTY),
 *    so fallback queries BR directly while preserving the real basicInfo.region.
 */
const garenaowFreeFireLikesProvider: FreeFireProvider = {
  id: 'garenaow-freefirelikes',
  label: 'FreeFireLikes API (Fallback)',
  requiresRegion: false,
  isConfigured: () => true,
  async fetchAccount(uid: string, region: string): Promise<ProviderAttemptResult> {
    const requested = region && region !== 'AUTO' ? region.toUpperCase() : 'BR';
    const regionCandidates = requested === 'BR' ? ['BR'] : ['BR', requested];
    let lastResult: ProviderAttemptResult = {
      providerId: this.id,
      ok: false,
      errorCode: 'NOT_FOUND',
      message: 'Account not found on FreeFireLikes API.',
    };

    for (const candidateRegion of regionCandidates) {
      const url = `https://garenaow.freefirelikes.com/GetPlayer?uid=${encodeURIComponent(
        uid,
      )}&region=${encodeURIComponent(candidateRegion)}&images=true`;
      try {
        const { status, data } = await fetchJsonWithTimeout(url, {});
        if (status === 429) {
          return classifyHttpFailure(this.id, status);
        }
        if (status < 200 || status >= 300) {
          lastResult = classifyHttpFailure(this.id, status);
          continue;
        }
        if (!data || typeof data !== 'object') {
          lastResult = {
            providerId: this.id,
            ok: false,
            errorCode: 'INVALID_RESPONSE',
            message: 'FreeFireLikes API did not return valid JSON.',
          };
          continue;
        }

        const record = data as Record<string, unknown>;
        if (record.success === false) {
          const errCode = typeof record.error === 'string' ? record.error : '';
          if (errCode === 'ACCOUNTS_EMPTY') {
            lastResult = {
              providerId: this.id,
              ok: false,
              errorCode: 'PROVIDER_ERROR',
              message: `No active lookup accounts available in region ${candidateRegion}.`,
            };
            continue;
          }
          lastResult = {
            providerId: this.id,
            ok: false,
            errorCode: 'NOT_FOUND',
            message:
              typeof record.message === 'string' && record.message.trim()
                ? record.message.trim().slice(0, 140)
                : 'Account not found on FreeFireLikes API.',
          };
          continue;
        }

        const normalized = normalizeProviderPayload(data, uid, candidateRegion, this.id);
        if (!normalized) {
          lastResult = {
            providerId: this.id,
            ok: false,
            errorCode: 'INVALID_RESPONSE',
            message: 'FreeFireLikes API response did not include valid result.basicInfo.',
          };
          continue;
        }
        return { providerId: this.id, ok: true, account: normalized };
      } catch (err) {
        const isTimeout = err instanceof Error && (err.name === 'TimeoutError' || err.name === 'AbortError');
        lastResult = {
          providerId: this.id,
          ok: false,
          errorCode: isTimeout ? 'TIMEOUT' : 'PROVIDER_ERROR',
          message: isTimeout
            ? 'FreeFireLikes API timed out.'
            : 'FreeFireLikes API is currently unreachable.',
        };
        if (isTimeout) break;
      }
    }

    return lastResult;
  },
};

/**
 * 1. Custom private/env provider configured via server-side environment variables:
 *    FF_API_URL, optional FF_API_KEY, FF_API_KEY_HEADER, FF_API_HOST
 */
const customEnvProvider: FreeFireProvider = {
  id: 'custom-env',
  label: 'Configured Private API',
  requiresRegion: false,
  isConfigured: () => Boolean(process.env.FF_API_URL && process.env.FF_API_URL.trim().length > 0),
  async fetchAccount(uid: string, region: string): Promise<ProviderAttemptResult> {
    const rawTemplate = process.env.FF_API_URL?.trim();
    if (!rawTemplate) {
      return { providerId: this.id, ok: false, errorCode: 'PROVIDER_ERROR', message: 'Not configured.' };
    }
    const url = buildSafeCustomUrl(rawTemplate, uid, region);
    if (!url) {
      return { providerId: this.id, ok: false, errorCode: 'PROVIDER_ERROR', message: 'Invalid configured API URL.' };
    }

    const headers: Record<string, string> = {};
    const apiKey = process.env.FF_API_KEY?.trim();
    const apiKeyHeader = process.env.FF_API_KEY_HEADER?.trim();
    const apiHost = process.env.FF_API_HOST?.trim();

    if (apiKey) {
      if (apiKeyHeader?.toLowerCase() === 'authorization') {
        headers.Authorization = apiKey.toLowerCase().startsWith('bearer ') ? apiKey : `Bearer ${apiKey}`;
      } else if (apiKeyHeader) {
        headers[apiKeyHeader] = apiKey;
      } else {
        headers['x-api-key'] = apiKey;
      }
    }
    if (apiHost) {
      headers['x-rapidapi-host'] = apiHost;
    }

    try {
      const { status, data } = await fetchJsonWithTimeout(url, headers);
      if (status < 200 || status >= 300) {
        return classifyHttpFailure(this.id, status);
      }
      const normalized = normalizeProviderPayload(data, uid, region, this.id);
      if (!normalized) {
        return { providerId: this.id, ok: false, errorCode: 'INVALID_RESPONSE', message: 'Provider response did not include valid account info.' };
      }
      return { providerId: this.id, ok: true, account: normalized };
    } catch (err) {
      const isTimeout = err instanceof Error && (err.name === 'TimeoutError' || err.name === 'AbortError');
      return {
        providerId: this.id,
        ok: false,
        errorCode: isTimeout ? 'TIMEOUT' : 'PROVIDER_ERROR',
        message: isTimeout ? 'Configured provider timed out.' : 'Configured provider unreachable.',
      };
    }
  },
};

/**
 * 3. Fallback Community Free Fire Info API adapter (paulafredo/free-fire-info-api)
 *    Endpoint: https://glob-info2.vercel.app/info?uid={UID}
 *    Expected payload under basicInfo: nickname, accountId, level, region,
 *    createAt, lastLoginAt, liked, headPic.
 *
 *    NOTE: Live backend verification on 2026-12-20 returned HTTP 500 HTML
 *    (no JSON / no verifiable createAt) for tested UIDs 871902693, 305000592,
 *    and 1633864660. Kept disabled by default until the upstream host recovers.
 *    Set ENABLE_GLOB_INFO=true on the server once verified live.
 */
const globInfoProvider: FreeFireProvider = {
  id: 'glob-info',
  label: 'Glob-Info API (Fallback · glob-info2.vercel.app)',
  requiresRegion: false,
  isConfigured: () => process.env.ENABLE_GLOB_INFO?.trim().toLowerCase() === 'true',
  async fetchAccount(uid: string, region: string): Promise<ProviderAttemptResult> {
    const url = `https://glob-info2.vercel.app/info?uid=${encodeURIComponent(uid)}`;
    try {
      const { status, data } = await fetchJsonWithTimeout(url, {});
      if (status < 200 || status >= 300) {
        if (status >= 500) {
          return {
            providerId: this.id,
            ok: false,
            errorCode: 'PROVIDER_ERROR',
            message: `Glob-Info API returned HTTP ${status} (upstream server error).`,
          };
        }
        return classifyHttpFailure(this.id, status);
      }
      if (!data || typeof data !== 'object') {
        return {
          providerId: this.id,
          ok: false,
          errorCode: 'INVALID_RESPONSE',
          message: 'Glob-Info API did not return valid JSON account data.',
        };
      }
      const normalized = normalizeProviderPayload(data, uid, region, this.id);
      if (!normalized) {
        return {
          providerId: this.id,
          ok: false,
          errorCode: 'NOT_FOUND',
          message: 'No valid basicInfo account record returned by Glob-Info API.',
        };
      }
      return { providerId: this.id, ok: true, account: normalized };
    } catch (err) {
      const isTimeout = err instanceof Error && (err.name === 'TimeoutError' || err.name === 'AbortError');
      return {
        providerId: this.id,
        ok: false,
        errorCode: isTimeout ? 'TIMEOUT' : 'PROVIDER_ERROR',
        message: isTimeout
          ? 'Glob-Info API timed out.'
          : 'Glob-Info API is currently unreachable.',
      };
    }
  },
};

/**
 * 2. Community Free-FF-API adapter (jinix6/free-ff-api format)
 */
const freeFfOnRenderProvider: FreeFireProvider = {
  id: 'free-ff-api',
  label: 'Regional Account API',
  requiresRegion: true,
  isConfigured: () => true,
  async fetchAccount(uid: string, region: string): Promise<ProviderAttemptResult> {
    const regionsToTry = region && region !== 'AUTO' ? [region] : AUTO_FALLBACK_REGIONS.slice(0, 3);
    let lastResult: ProviderAttemptResult = {
      providerId: this.id,
      ok: false,
      errorCode: 'NOT_FOUND',
      message: 'Account not found in checked regions.',
    };

    for (const candidateRegion of regionsToTry) {
      const url = `https://free-ff-api-src-5plp.onrender.com/api/v1/account?region=${encodeURIComponent(candidateRegion)}&uid=${encodeURIComponent(uid)}`;
      try {
        const { status, data } = await fetchJsonWithTimeout(url, {});
        if (status === 429) {
          return classifyHttpFailure(this.id, status);
        }
        if (status < 200 || status >= 300) {
          lastResult = classifyHttpFailure(this.id, status);
          continue;
        }
        const normalized = normalizeProviderPayload(data, uid, candidateRegion, this.id);
        if (normalized) {
          return { providerId: this.id, ok: true, account: normalized };
        }
      } catch (err) {
        const isTimeout = err instanceof Error && (err.name === 'TimeoutError' || err.name === 'AbortError');
        lastResult = {
          providerId: this.id,
          ok: false,
          errorCode: isTimeout ? 'TIMEOUT' : 'PROVIDER_ERROR',
          message: isTimeout ? 'Regional Account API timed out.' : 'Regional Account API unreachable.',
        };
        if (isTimeout) break;
      }
    }
    return lastResult;
  },
};

export const PROVIDERS: FreeFireProvider[] = [
  auraffxProvider,
  garenaowFreeFireLikesProvider,
  customEnvProvider,
  freeFfOnRenderProvider,
  globInfoProvider,
];

export interface ProviderStatusSummary {
  id: string;
  label: string;
  configured: boolean;
  requiresRegion: boolean;
}

export function getProviderStatuses(): ProviderStatusSummary[] {
  return PROVIDERS.map((p) => ({
    id: p.id,
    label: p.label,
    configured: p.isConfigured(),
    requiresRegion: p.requiresRegion,
  }));
}

export interface ProviderDiagnostic {
  providerId: string;
  code: string;
  message: string;
}

export interface AccountLookupOutcome {
  ok: boolean;
  account?: NormalizedFreeFireAccount;
  code?: 'NOT_FOUND' | 'PROVIDER_UNAVAILABLE' | 'RATE_LIMITED';
  message?: string;
  attemptedProviders: string[];
  diagnostics: ProviderDiagnostic[];
}

export async function lookupFreeFireAccount(
  uid: string,
  region: string,
): Promise<AccountLookupOutcome> {
  const activeProviders = PROVIDERS.filter((p) => p.isConfigured());
  const attemptedProviders: string[] = [];
  const diagnostics: ProviderDiagnostic[] = [];
  let bestPartial: NormalizedFreeFireAccount | null = null;
  let sawRateLimit = false;
  let sawNetworkError = false;

  for (const provider of activeProviders) {
    attemptedProviders.push(provider.id);
    const result = await provider.fetchAccount(uid, region);
    if (result.ok && result.account) {
      if (result.account.creationDateAvailable) {
        return {
          ok: true,
          account: result.account,
          attemptedProviders,
          diagnostics,
        };
      }
      // Keep real partial account (without creation date) as fallback only if no provider yields createAt
      if (!bestPartial) {
        bestPartial = result.account;
      }
      diagnostics.push({
        providerId: provider.id,
        code: 'MISSING_CREATE_AT',
        message: 'Profile returned without a verified creation timestamp.',
      });
      continue;
    }

    diagnostics.push({
      providerId: provider.id,
      code: result.errorCode || 'PROVIDER_ERROR',
      message: result.message || 'Provider did not return account data.',
    });

    if (result.errorCode === 'RATE_LIMITED') sawRateLimit = true;
    if (
      result.errorCode === 'PROVIDER_ERROR' ||
      result.errorCode === 'TIMEOUT' ||
      result.errorCode === 'INVALID_RESPONSE'
    ) {
      sawNetworkError = true;
    }
  }

  if (bestPartial) {
    return {
      ok: true,
      account: bestPartial,
      attemptedProviders,
      diagnostics,
    };
  }

  if (sawRateLimit) {
    return {
      ok: false,
      code: 'RATE_LIMITED',
      message: 'External Free Fire data providers are temporarily rate-limited. Please try again shortly.',
      attemptedProviders,
      diagnostics,
    };
  }

  if (sawNetworkError) {
    return {
      ok: false,
      code: 'PROVIDER_UNAVAILABLE',
      message:
        'Live Free Fire data providers are currently unavailable or returning server errors. No fake or estimated account data was generated.',
      attemptedProviders,
      diagnostics,
    };
  }

  return {
    ok: false,
    code: 'NOT_FOUND',
    message:
      'No verified Free Fire account data was found for this UID in the selected region. Try selecting the specific server region and check again.',
    attemptedProviders,
    diagnostics,
  };
}
