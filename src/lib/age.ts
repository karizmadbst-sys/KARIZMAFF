import type { AccountAgeBreakdown } from '../types/account';

export const FREE_FIRE_MIN_UNIX = 1501545600; // 2017-08-01T00:00:00Z

export function isValidUnixCreation(unix: number | null | undefined): unix is number {
  if (typeof unix !== 'number' || !Number.isFinite(unix)) return false;
  const maxAllowed = Math.floor(Date.now() / 1000) + 86_400;
  return unix >= FREE_FIRE_MIN_UNIX && unix <= maxAllowed;
}

/**
 * Exact UTC calendar breakdown from verified Unix epoch seconds to today.
 */
export function computeAgeFromUnix(createAtUnix: number, nowMs: number = Date.now()): AccountAgeBreakdown | null {
  if (!isValidUnixCreation(createAtUnix)) return null;

  const created = new Date(createAtUnix * 1000);
  const now = new Date(nowMs);
  const safeCreated = created.getTime() > now.getTime() ? now : created;

  let years = now.getUTCFullYear() - safeCreated.getUTCFullYear();
  let months = now.getUTCMonth() - safeCreated.getUTCMonth();
  let days = now.getUTCDate() - safeCreated.getUTCDate();

  if (days < 0) {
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
    createdAtUnix: Math.floor(createAtUnix),
    createdAtIso: safeCreated.toISOString(),
  };
}

export function formatCalendarDate(unixSeconds: number, lang: 'en' | 'ar'): string {
  const date = new Date(unixSeconds * 1000);
  const locale = lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-US';
  return new Intl.DateTimeFormat(locale, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
    numberingSystem: 'latn',
  }).format(date);
}

export function formatRelativeDateTime(ms: number, lang: 'en' | 'ar'): string {
  if (!ms) return '—';
  const locale = lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-US';
  return new Intl.DateTimeFormat(locale, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    numberingSystem: 'latn',
  }).format(new Date(ms));
}

export function formatDateTimeExact(unixSeconds: number, lang: 'en' | 'ar'): string {
  const date = new Date(unixSeconds * 1000);
  const locale = lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-US';
  const datePart = new Intl.DateTimeFormat(locale, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    numberingSystem: 'latn',
  }).format(date);
  const timePart = new Intl.DateTimeFormat(locale, {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    numberingSystem: 'latn',
  }).format(date);
  return lang === 'ar' ? `${datePart} في ${timePart}` : `${datePart} at ${timePart}`;
}

export function formatShortAge(
  years: number,
  months: number,
  days: number,
  lang: 'en' | 'ar',
): string {
  if (lang === 'ar') {
    if (years >= 1) {
      if (years === 1) return 'سنة واحدة';
      if (years === 2) return 'سنتان';
      return `${years} سنوات`;
    }
    if (months >= 1) {
      if (months === 1) return 'شهر واحد';
      if (months === 2) return 'شهران';
      return `${months} أشهر`;
    }
    if (days === 1) return 'يوم واحد';
    if (days === 2) return 'يومان';
    return `${days} يوم`;
  }
  if (years >= 1) return `${years} ${years === 1 ? 'year' : 'years'}`;
  if (months >= 1) return `${months} ${months === 1 ? 'month' : 'months'}`;
  return `${days} ${days === 1 ? 'day' : 'days'}`;
}

export function formatDetailedAge(
  years: number,
  months: number,
  days: number,
  lang: 'en' | 'ar',
): string {
  if (lang === 'ar') {
    const y = years === 1 ? 'سنة' : years === 2 ? 'سنتان' : `${years} سنوات`;
    const m = months === 1 ? 'شهر' : months === 2 ? 'شهران' : `${months} أشهر`;
    const d = days === 1 ? 'يوم' : days === 2 ? 'يومان' : `${days} يوم`;
    return `${y} و ${m} و ${d}`;
  }
  const y = `${years} ${years === 1 ? 'Year' : 'Years'}`;
  const m = `${months} ${months === 1 ? 'Month' : 'Months'}`;
  const d = `${days} ${days === 1 ? 'Day' : 'Days'}`;
  return `${y}, ${m}, ${d}`;
}

export function getAccountEraLabel(unixSeconds: number, lang: 'en' | 'ar'): string {
  const year = new Date(unixSeconds * 1000).getUTCFullYear();
  if (year <= 2017) return lang === 'ar' ? 'مؤسس 2017' : '2017 Pioneer';
  if (year === 2018) return lang === 'ar' ? 'مخضرم 2018' : '2018 Veteran';
  if (year === 2019) return lang === 'ar' ? 'كلاسيكي 2019' : '2019 Classic';
  if (year === 2020) return lang === 'ar' ? 'جيل 2020' : '2020 Era';
  if (year === 2021) return lang === 'ar' ? 'جيل 2021' : '2021 Era';
  return lang === 'ar' ? `انضم في ${year}` : `Joined ${year}`;
}
