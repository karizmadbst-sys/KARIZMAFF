import {
  AlertCircle,
  Bookmark,
  BookmarkCheck,
  Calendar,
  CalendarClock,
  Check,
  Clock,
  Copy,
  Crown,
  Globe,
  Hash,
  Heart,
  RefreshCw,
  RotateCcw,
  Share2,
  Users,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  computeAgeFromUnix,
  formatDateTimeExact,
  formatDetailedAge,
  formatShortAge,
} from '../lib/age';
import type { Lang, Translations } from '../lib/i18n';
import type { FreeFireAccountResult } from '../types/account';

interface AccountResultCardProps {
  account: FreeFireAccountResult;
  lang: Lang;
  t: Translations;
  isSaved: boolean;
  isSaving: boolean;
  isRefreshing: boolean;
  isSignedIn: boolean;
  isAdmin?: boolean;
  onSave: () => void;
  onRefresh: () => void;
  onSignInPrompt: () => void;
  onCheckAnother: () => void;
}

export function AccountResultCard({
  account,
  lang,
  t,
  isSaved,
  isSaving,
  isRefreshing,
  isSignedIn,
  isAdmin = false,
  onSave,
  onRefresh,
  onSignInPrompt,
  onCheckAnother,
}: AccountResultCardProps) {
  const [accentTheme, setAccentTheme] = useState<'purple' | 'gold'>('purple');
  const [copiedUid, setCopiedUid] = useState(false);
  const [copiedNickname, setCopiedNickname] = useState(false);
  const [copiedCreationDate, setCopiedCreationDate] = useState(false);
  const [copiedBio, setCopiedBio] = useState(false);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);

  useEffect(() => {
    setAvatarFailed(false);
  }, [account.uid, account.avatarUrl]);

  const isGold = accentTheme === 'gold';

  const liveAge =
    account.creationDateAvailable && account.createAtUnix
      ? computeAgeFromUnix(account.createAtUnix) || account.age
      : null;

  const formattedCreatedExact =
    account.creationDateAvailable && account.createAtUnix
      ? formatDateTimeExact(account.createAtUnix, lang)
      : null;

  const formattedLastLogin = account.lastLoginAtUnix
    ? formatDateTimeExact(account.lastLoginAtUnix, lang)
    : null;

  const shortAgeText = liveAge
    ? formatShortAge(liveAge.years, liveAge.months, liveAge.days, lang)
    : null;

  const detailedAgeText = liveAge
    ? formatDetailedAge(liveAge.years, liveAge.months, liveAge.days, lang)
    : null;

  const numLocale = 'en-US';
  const showOriginalAvatar = Boolean(account.avatarUrl) && !avatarFailed;

  const handleCopy = async (text: string, onDone: (v: boolean) => void) => {
    try {
      await navigator.clipboard.writeText(text);
      onDone(true);
      setTimeout(() => onDone(false), 1800);
    } catch {
      // Clipboard may be restricted inside some frames
    }
  };

  const handleCopySummary = () => {
    const lines = [
      'KARIZMA FF CHECKER',
      `${t.result.nickname}: ${account.nickname}`,
      `${t.result.uid}: ${account.uid}`,
      `${t.result.level}: ${account.level !== null ? `Lv.${account.level}` : t.result.notProvided}`,
      `${t.result.region}: ${account.region}`,
    ];
    if (account.liked !== null) {
      lines.push(`${t.result.likes}: ${account.liked.toLocaleString('en-US')}`);
    }
    if (account.primeLevel !== null) {
      lines.push(`${t.result.primeLevel}: ${account.primeLevel}`);
    }
    if (formattedCreatedExact && detailedAgeText && liveAge) {
      lines.push(`${t.result.creationDate}: ${formattedCreatedExact}`);
      lines.push(`${t.result.accountAge}: ${detailedAgeText}`);
      lines.push(`${t.result.totalDays}: ${liveAge.totalDays.toLocaleString('en-US')}`);
    } else {
      lines.push(`${t.result.creationDate}: ${t.result.unavailableDate}`);
    }
    if (formattedLastLogin) {
      lines.push(`${t.result.lastLogin}: ${formattedLastLogin}`);
    }
    if (account.signature) {
      lines.push(`${t.result.signature}: ${account.signature}`);
    }
    void handleCopy(lines.join('\n'), setCopiedSummary);
  };

  const handleShareLink = () => {
    const url = `${window.location.origin}${window.location.pathname}?uid=${encodeURIComponent(
      account.uid,
    )}&region=${encodeURIComponent(account.region)}`;
    void handleCopy(url, setCopiedLink);
  };

  const cardOuterClass = isGold
    ? 'border-[#d4af37]/45 shadow-[0_24px_60px_rgba(0,0,0,0.72),0_0_40px_rgba(212,175,55,0.14)]'
    : 'border-purple-500/45 shadow-[0_24px_60px_rgba(0,0,0,0.72),0_0_40px_rgba(168,85,247,0.18)]';

  const radialGlowStyle = isGold
    ? 'radial-gradient(ellipse at 18% 8%, rgba(212,175,55,0.22) 0%, transparent 52%), radial-gradient(ellipse at 85% 95%, rgba(180,130,30,0.12) 0%, transparent 50%)'
    : 'radial-gradient(ellipse at 18% 8%, rgba(168,85,247,0.26) 0%, transparent 52%), radial-gradient(ellipse at 85% 95%, rgba(126,34,206,0.14) 0%, transparent 50%)';

  const accentBorder = isGold ? 'border-[#d4af37]/45' : 'border-purple-500/45';
  const accentText = isGold ? 'text-[#f3d27a]' : 'text-purple-300';
  const accentBgSoft = isGold ? 'bg-[#d4af37]/10' : 'bg-purple-500/12';
  const accentIcon = isGold ? 'text-[#e5c158]' : 'text-purple-400';

  const primeLabel =
    account.primeLevel !== null
      ? lang === 'ar'
        ? `المستوى ${account.primeLevel} برايم`
        : `Prime Level ${account.primeLevel}`
      : null;

  return (
    <div className="mx-auto max-w-2xl space-y-2.5">
    <section
      aria-label="Account verification results"
      className={`relative overflow-hidden rounded-[26px] border bg-[#09080c] ${cardOuterClass} transition-colors duration-200`}
    >
      {/* Subtle diagonal luxury glow matching reference card */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{ backgroundImage: radialGlowStyle }}
      />

      <div className="relative p-5 sm:p-7 space-y-6">
        {/* Top Bar: Profile Avatar + Accent Switch & Refresh Button */}
        <div className="flex items-start justify-between gap-4">
          <div className="relative flex h-24 w-24 sm:h-28 sm:w-28 aspect-square shrink-0 items-center justify-center bg-transparent">
            {showOriginalAvatar ? (
              <img
                src={account.avatarUrl!}
                alt={account.nickname}
                referrerPolicy="no-referrer"
                decoding="sync"
                onError={() => setAvatarFailed(true)}
                className="block h-full w-full object-contain object-center"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center rounded-sm border border-white/25 bg-black/50 font-display text-3xl font-bold text-white">
                {(account.nickname || 'FF').slice(0, 2).toUpperCase()}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Compact Purple / Gold card theme switch */}
            <div
              role="group"
              aria-label="Result card accent"
              className="inline-flex items-center rounded-full border border-white/15 bg-black/50 p-0.5 text-[11px] font-medium"
            >
              <button
                type="button"
                onClick={() => setAccentTheme('purple')}
                className={`rounded-full px-2.5 py-1 transition-colors cursor-pointer ${
                  !isGold
                    ? 'bg-purple-600/80 text-white'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                {t.result.themePurple}
              </button>
              <button
                type="button"
                onClick={() => setAccentTheme('gold')}
                className={`rounded-full px-2.5 py-1 transition-colors cursor-pointer ${
                  isGold
                    ? 'bg-[#c9a227] text-black font-semibold'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                {t.result.themeGold}
              </button>
            </div>

            {/* Circular Refresh Data button (mirrors reference top corner button) */}
            <button
              type="button"
              onClick={onRefresh}
              disabled={isRefreshing}
              title={isRefreshing ? t.result.refreshingData : t.result.refreshData}
              aria-label={t.result.refreshData}
              className={`inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-black/50 hover:bg-white/10 text-zinc-100 transition-colors cursor-pointer disabled:opacity-60`}
            >
              <RefreshCw
                className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
            </button>
          </div>
        </div>

        {/* Identity Row: Player Nickname (with Copy button) & Account Level */}
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-white leading-tight break-words min-w-0">
              {account.nickname}
            </h2>
            <button
              type="button"
              onClick={() => void handleCopy(account.nickname, setCopiedNickname)}
              aria-label={t.result.copyNickname}
              title={copiedNickname ? t.result.copied : t.result.copyNickname}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-white/5 hover:bg-white/15 text-zinc-200 transition-colors cursor-pointer"
            >
              {copiedNickname ? (
                <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
              ) : (
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>
          </div>

          {account.level !== null && (
            <div
              className={`shrink-0 rounded-full border px-4 py-1 font-mono text-sm sm:text-base font-semibold tabular-nums ${accentBorder} ${accentBgSoft} ${accentText}`}
            >
              Lv.{account.level}
            </div>
          )}
        </div>

        {/* Metadata Inline Row: UID · Likes · Region (mirrors reference order cleanly in RTL & LTR) */}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2.5 text-sm text-zinc-200">
          <div className="inline-flex items-center gap-2">
            <Hash className={`h-4 w-4 ${accentIcon}`} aria-hidden="true" />
            <span className="text-zinc-400">{t.result.uid}:</span>
            <span className="font-mono font-semibold tabular-nums text-white">
              {account.uid}
            </span>
            <button
              type="button"
              onClick={() => void handleCopy(account.uid, setCopiedUid)}
              aria-label={t.result.copyUid}
              title={copiedUid ? t.result.copied : t.result.copyUid}
              className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-white/15 bg-white/5 hover:bg-white/15 text-zinc-200 transition-colors cursor-pointer"
            >
              {copiedUid ? (
                <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
              ) : (
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>
          </div>

          <div className="inline-flex items-center gap-1.5">
            <Heart className="h-4 w-4 text-rose-400" aria-hidden="true" />
            <span className="text-zinc-400">{t.result.likes}:</span>
            <span className="font-mono font-semibold tabular-nums text-white">
              {account.liked !== null
                ? account.liked.toLocaleString(numLocale)
                : t.result.notProvided}
            </span>
          </div>

          <div className="inline-flex items-center gap-1.5">
            <Globe className={`h-4 w-4 ${accentIcon}`} aria-hidden="true" />
            <span className="text-zinc-400">{t.result.region}:</span>
            <span className="font-semibold text-white">{account.region}</span>
          </div>

          {account.guildName && (
            <div className="inline-flex items-center gap-1.5">
              <Users className={`h-4 w-4 ${accentIcon}`} aria-hidden="true" />
              <span className="text-zinc-400">{t.result.guild}:</span>
              <span className="font-semibold text-white">{account.guildName}</span>
            </div>
          )}
        </div>

        {/* Highlight Strip: Prime Level & Short Account Age */}
        {(primeLabel || shortAgeText) && (
          <div className="flex flex-wrap items-center gap-3">
            {primeLabel && (
              <div className="inline-flex items-center gap-2 rounded-full border border-[#d4af37]/50 bg-[#d4af37]/12 px-4 py-1.5 text-sm font-semibold text-[#f6d983]">
                <Crown className="h-4 w-4 text-[#e5c158]" aria-hidden="true" />
                <span>{primeLabel}</span>
              </div>
            )}

            {shortAgeText && (
              <div
                className={`inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-sm font-semibold ${accentBorder} ${accentBgSoft} ${accentText}`}
              >
                <CalendarClock className="h-4 w-4" aria-hidden="true" />
                <span>
                  {t.result.shortAgeLabel}: {shortAgeText}
                </span>
              </div>
            )}
          </div>
        )}

        {/* Main Detailed Timeline Card (Creation Date, Detailed Age Y/M/D, Total Days, Last Login) */}
        <div className="rounded-2xl border border-white/10 bg-[#121118]/90 divide-y divide-white/8">
          {liveAge && formattedCreatedExact && detailedAgeText ? (
            <>
              <div className="flex items-start justify-between gap-3 px-4 sm:px-5 py-3.5 text-sm sm:text-base">
                <div className="flex items-start gap-3 min-w-0">
                  <Calendar
                    className={`h-5 w-5 shrink-0 mt-0.5 ${accentIcon}`}
                    aria-hidden="true"
                  />
                  <div className="min-w-0 leading-relaxed">
                    <span className="text-zinc-400">{t.result.creationDate}: </span>
                    <span className="font-semibold text-white">
                      {formattedCreatedExact}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    void handleCopy(formattedCreatedExact, setCopiedCreationDate)
                  }
                  aria-label={t.result.copyCreationDate}
                  title={
                    copiedCreationDate ? t.result.copied : t.result.copyCreationDate
                  }
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-white/5 hover:bg-white/15 text-zinc-200 transition-colors cursor-pointer"
                >
                  {copiedCreationDate ? (
                    <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                </button>
              </div>

              <div className="flex items-start gap-3 px-4 sm:px-5 py-3.5 text-sm sm:text-base">
                <CalendarClock
                  className={`h-5 w-5 shrink-0 mt-0.5 ${accentIcon}`}
                  aria-hidden="true"
                />
                <div className="min-w-0 space-y-1">
                  <div className="leading-relaxed">
                    <span className="text-zinc-400">{t.result.accountAge}: </span>
                    <span className={`font-bold ${accentText}`}>
                      {detailedAgeText}
                    </span>
                  </div>
                  <div className="text-xs text-zinc-400 font-mono tabular-nums">
                    {t.result.totalDays}:{' '}
                    <span className="text-zinc-200 font-semibold">
                      {liveAge.totalDays.toLocaleString(numLocale)}
                    </span>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="flex items-start gap-3 px-4 sm:px-5 py-4">
              <AlertCircle
                className="h-5 w-5 shrink-0 mt-0.5 text-amber-400"
                aria-hidden="true"
              />
              <div className="space-y-1 text-sm">
                <p className="font-semibold text-amber-200">
                  {t.result.creationDate}: {t.result.unavailableDate}
                </p>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  {t.result.unavailableDateHelp}
                </p>
              </div>
            </div>
          )}

          <div className="flex items-start gap-3 px-4 sm:px-5 py-3.5 text-sm sm:text-base">
            <Clock
              className={`h-5 w-5 shrink-0 mt-0.5 ${accentIcon}`}
              aria-hidden="true"
            />
            <div className="min-w-0 leading-relaxed">
              <span className="text-zinc-400">{t.result.lastLogin}: </span>
              <span
                className={
                  formattedLastLogin
                    ? 'font-medium text-zinc-100'
                    : 'text-zinc-500 text-sm'
                }
              >
                {formattedLastLogin || t.result.notProvided}
              </span>
            </div>
          </div>
        </div>

        {/* Optional Extra Verified Metadata (hidden automatically if absent from API) */}
        {(account.badgeCount !== null || account.releaseVersion) && (
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-zinc-400 px-1">
            {account.badgeCount !== null && (
              <span className="tabular-nums">
                {t.result.badges}:{' '}
                <strong className="text-zinc-100 font-medium font-mono">
                  {account.badgeCount.toLocaleString(numLocale)}
                </strong>
              </span>
            )}
            {account.releaseVersion && (
              <span>
                {t.result.version}:{' '}
                <strong className="text-zinc-100 font-medium font-mono">
                  {account.releaseVersion}
                </strong>
              </span>
            )}
          </div>
        )}

        {/* Bio / Signature Section with Copy Bio Button */}
        <div className="space-y-2">
          <p className="text-xs font-semibold text-zinc-400 px-1">
            {t.result.signature}
          </p>
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-white/12 bg-black/45 px-4 py-3.5">
            {account.signature ? (
              <>
                <p
                  className={`text-sm sm:text-base font-medium leading-relaxed break-words min-w-0 flex-1 ${
                    isGold ? 'text-[#f3d27a]' : 'text-purple-200'
                  }`}
                >
                  {account.signature}
                </p>
                <button
                  type="button"
                  onClick={() => void handleCopy(account.signature || '', setCopiedBio)}
                  title={copiedBio ? t.result.copied : t.result.copyBio}
                  aria-label={t.result.copyBio}
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/5 hover:bg-white/12 text-zinc-100 transition-colors cursor-pointer"
                >
                  {copiedBio ? (
                    <Check className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                  ) : (
                    <Copy className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </>
            ) : (
              <p className="text-sm text-zinc-500">{t.result.bioUnavailable}</p>
            )}
          </div>
        </div>
      </div>
    </section>

    <div className="space-y-3 pt-1">
      {isAdmin && (
        <div className="px-2 text-center text-xs text-zinc-500">
          {t.result.sourceLabel}:{' '}
          <span className="font-mono text-zinc-300">{account.provider}</span>
        </div>
      )}

      {/* Action Controls kept outside the result card */}
      <div className="flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          onClick={isSignedIn ? onSave : onSignInPrompt}
          disabled={isSaving}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold whitespace-nowrap transition-all cursor-pointer disabled:opacity-60 ${
            isSaved
              ? `border ${accentBorder} ${accentBgSoft} ${accentText}`
              : isGold
                ? 'bg-[#c9a227] hover:bg-[#dfb93c] text-black'
                : 'bg-purple-600 hover:bg-purple-500 text-white'
          }`}
        >
          {isSaved ? (
            <BookmarkCheck className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span>{isSaved ? t.result.savedAccount : t.result.saveAccount}</span>
        </button>

        <button
          type="button"
          onClick={handleCopySummary}
          className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 hover:border-white/30 bg-white/5 px-3 py-2 text-xs font-medium text-zinc-200 whitespace-nowrap transition-colors cursor-pointer"
        >
          {copiedSummary ? (
            <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
          ) : (
            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span>{copiedSummary ? t.result.copied : t.result.copySummary}</span>
        </button>

        <button
          type="button"
          onClick={handleShareLink}
          className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 hover:border-white/30 bg-white/5 px-3 py-2 text-xs font-medium text-zinc-200 whitespace-nowrap transition-colors cursor-pointer"
        >
          {copiedLink ? (
            <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
          ) : (
            <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span>{copiedLink ? t.result.linkCopied : t.result.shareLink}</span>
        </button>

        <button
          type="button"
          onClick={onCheckAnother}
          className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 hover:border-white/30 bg-white/5 px-3 py-2 text-xs font-medium text-zinc-200 whitespace-nowrap transition-colors cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{t.result.checkAnother}</span>
        </button>
      </div>
    </div>
    </div>
  );
}
