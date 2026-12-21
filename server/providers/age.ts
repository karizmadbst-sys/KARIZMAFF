import type { AccountAgeBreakdown } from './types.ts';

// Free Fire first soft-launched in August 2017.
export const FREE_FIRE_MIN_UNIX = 1501545600; // 2017-08-01T00:00:00Z

export function normalizeUnixSeconds(raw: unknown): number | null {
  if (raw === null || raw === undefined || raw === '') return null;
  let seconds: number | null = null;
  if (typeof raw === 'number') {
    if (!Number.isFinite(raw) || raw <= 0) return null;
    seconds = raw > 10_000_000_000 ? Math.floor(raw / 1000) : Math.floor(raw);
  } else if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed || trimmed.toLowerCase() === 'none' || trimmed.toLowerCase() === 'null') {
      return null;
    }
    const num = Number(trimmed);
    if (Number.isFinite(num) && num > 0) {
      seconds = num > 10_000_000_000 ? Math.floor(num / 1000) : Math.floor(num);
    } else {
      const parsedMs = Date.parse(trimmed);
      if (Number.isFinite(parsedMs) && parsedMs > 0) {
        seconds = Math.floor(parsedMs / 1000);
      }
    }
  }
  if (seconds === null) return null;

  const maxAllowed = Math.floor(Date.now() / 1000) + 86_400; // allow 24h clock skew
  if (seconds < FREE_FIRE_MIN_UNIX || seconds > maxAllowed) {
    return null;
  }
  return seconds;
}

export function calculateAccountAge(
  createAtUnix: number,
  nowMs: number = Date.now(),
): AccountAgeBreakdown | null {
  const validUnix = normalizeUnixSeconds(createAtUnix);
  if (validUnix === null) return null;

  const created = new Date(validUnix * 1000);
  const now = new Date(nowMs);

  // Clamp if somehow slightly ahead due to clock skew
  const safeCreated = created.getTime() > now.getTime() ? now : created;

  const startYear = safeCreated.getUTCFullYear();
  const startMonth = safeCreated.getUTCMonth();
  const startDay = safeCreated.getUTCDate();

  let years = now.getUTCFullYear() - startYear;
  let months = now.getUTCMonth() - startMonth;
  let days = now.getUTCDate() - startDay;

  if (days < 0) {
    // Days in the previous UTC month relative to `now`
    const prevMonthEnd = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 0));
    days += prevMonthEnd.getUTCDate();
    months -= 1;
  }

  if (months < 0) {
    months += 12;
    years -= 1;
  }

  if (years < 0) {
    years = 0;
    months = 0;
    days = 0;
  }

  const diffMs = Math.max(0, now.getTime() - safeCreated.getTime());
  const totalDays = Math.floor(diffMs / 86_400_000);

  return {
    years,
    months,
    days,
    totalDays,
    createdAtUnix: validUnix,
    createdAtIso: safeCreated.toISOString(),
  };
}
