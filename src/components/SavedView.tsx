import { Check, LogIn, RefreshCw, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { computeAgeFromUnix, formatCalendarDate } from '../lib/age';
import type { Lang, Translations } from '../lib/i18n';
import type { SavedAccountRecord } from '../types/account';

interface SavedViewProps {
  t: Translations;
  lang: Lang;
  isSignedIn: boolean;
  loading: boolean;
  records: SavedAccountRecord[];
  onSignIn: () => void;
  onRecheck: (uid: string, region: string) => void;
  onSaveNote: (playerUid: string, note: string) => Promise<void>;
  onDelete: (playerUid: string) => void;
}

export function SavedView({
  t,
  lang,
  isSignedIn,
  loading,
  records,
  onSignIn,
  onRecheck,
  onSaveNote,
  onDelete,
}: SavedViewProps) {
  const [draftNotes, setDraftNotes] = useState<Record<string, string>>({});
  const [savingNoteId, setSavingNoteId] = useState<string | null>(null);
  const [savedNoticeId, setSavedNoticeId] = useState<string | null>(null);

  if (!isSignedIn) {
    return (
      <section className="neon-panel rounded-2xl p-8 sm:p-12 text-center max-w-2xl mx-auto">
        <h2 className="font-display text-2xl font-bold text-white mb-2">
          {t.saved.signInTitle}
        </h2>
        <p className="text-sm text-zinc-400 max-w-md mx-auto mb-6 leading-relaxed">
          {t.saved.signInBody}
        </p>
        <button
          type="button"
          onClick={onSignIn}
          className="inline-flex items-center gap-2 rounded-lg bg-purple-600 hover:bg-purple-500 text-white px-5 py-2.5 text-sm font-semibold neon-glow-button transition-all cursor-pointer"
        >
          <LogIn className="h-4 w-4" aria-hidden="true" />
          <span>{t.nav.signIn}</span>
        </button>
      </section>
    );
  }

  const handleSaveNote = async (playerUid: string, currentNote: string) => {
    const value = (draftNotes[playerUid] ?? currentNote).trim().slice(0, 200);
    setSavingNoteId(playerUid);
    try {
      await onSaveNote(playerUid, value);
      setSavedNoticeId(playerUid);
      setTimeout(() => setSavedNoticeId(null), 1600);
    } finally {
      setSavingNoteId(null);
    }
  };

  const numLocale = 'en-US';

  return (
    <section className="space-y-6">
      <div>
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
          {t.saved.title}
        </h2>
        <p className="text-sm text-zinc-400 mt-1">{t.saved.subtitle}</p>
      </div>

      {loading && records.length === 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {[0, 1].map((i) => (
            <div key={i} className="neon-panel rounded-2xl p-6 h-48 animate-pulse" />
          ))}
        </div>
      ) : records.length === 0 ? (
        <div className="neon-panel rounded-2xl p-10 text-center space-y-2">
          <h3 className="text-base font-semibold text-white">
            {t.saved.emptyTitle}
          </h3>
          <p className="text-sm text-zinc-400 max-w-md mx-auto">
            {t.saved.emptyBody}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {records.map((rec) => {
            const age =
              rec.creationDateAvailable && rec.createAtUnix > 0
                ? computeAgeFromUnix(rec.createAtUnix)
                : null;
            const noteVal = draftNotes[rec.playerUid] ?? rec.note;
            const isSavingNote = savingNoteId === rec.playerUid;
            const showSaved = savedNoticeId === rec.playerUid;

            return (
              <article
                key={rec.playerUid}
                className="neon-panel rounded-2xl p-6 flex flex-col justify-between gap-5"
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="font-display text-xl font-bold text-white truncate">
                        {rec.nickname}
                      </h3>
                      <p className="text-xs text-zinc-400 font-mono tabular-nums mt-0.5">
                        {rec.playerUid} · {rec.region} · Lv.{rec.level || '—'}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onRecheck(rec.playerUid, rec.region)}
                        title={t.saved.recheck}
                        aria-label={t.saved.recheck}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-purple-500/35 hover:border-purple-400 text-purple-200 hover:text-white transition-colors cursor-pointer"
                      >
                        <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(rec.playerUid)}
                        title={t.saved.remove}
                        aria-label={t.saved.remove}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 hover:border-red-400/50 text-zinc-400 hover:text-red-300 transition-colors cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  {age ? (
                    <div className="flex flex-wrap items-baseline justify-between gap-2 pt-3 border-t border-white/10">
                      <div className="font-display text-xl font-bold text-purple-200 tabular-nums">
                        {age.years} {t.result.years} · {age.months}{' '}
                        {t.result.months} · {age.days} {t.result.days}
                      </div>
                      <div className="text-xs text-zinc-400 font-mono tabular-nums">
                        {age.totalDays.toLocaleString(numLocale)}{' '}
                        {t.saved.totalDaysLabel}
                      </div>
                      <p className="w-full text-xs text-zinc-400">
                        {t.saved.createdOn}:{' '}
                        <span className="text-zinc-200">
                          {formatCalendarDate(rec.createAtUnix, lang)}
                        </span>
                      </p>
                    </div>
                  ) : (
                    <p className="text-xs text-amber-300 pt-3 border-t border-white/10">
                      {t.result.unavailableDate}
                    </p>
                  )}
                </div>

                <div className="space-y-2 pt-3 border-t border-white/10">
                  <input
                    type="text"
                    maxLength={200}
                    value={noteVal}
                    onChange={(e) =>
                      setDraftNotes((prev) => ({
                        ...prev,
                        [rec.playerUid]: e.target.value,
                      }))
                    }
                    placeholder={t.saved.notePlaceholder}
                    className="w-full rounded-lg border border-white/10 focus:border-purple-400/60 bg-black/40 px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
                  />
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] text-zinc-500 tabular-nums">
                      {noteVal.length}/200
                    </span>
                    <button
                      type="button"
                      disabled={isSavingNote}
                      onClick={() => void handleSaveNote(rec.playerUid, rec.note)}
                      className="inline-flex items-center gap-1.5 rounded-md border border-purple-500/35 hover:border-purple-400 bg-purple-600/15 hover:bg-purple-600/30 px-3 py-1 text-xs font-medium text-purple-100 transition-colors cursor-pointer disabled:opacity-60"
                    >
                      {showSaved ? (
                        <Check className="h-3 w-3 text-emerald-400" aria-hidden="true" />
                      ) : null}
                      <span>{showSaved ? t.saved.noteSaved : t.saved.saveNote}</span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
