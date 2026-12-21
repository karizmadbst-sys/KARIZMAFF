import { LogIn, RefreshCw, Search, Trash2 } from 'lucide-react';
import { computeAgeFromUnix, formatRelativeDateTime } from '../lib/age';
import type { Lang, Translations } from '../lib/i18n';
import type { AccountCheckRecord } from '../types/account';

interface HistoryViewProps {
  t: Translations;
  lang: Lang;
  isSignedIn: boolean;
  loading: boolean;
  records: AccountCheckRecord[];
  onSignIn: () => void;
  onRefresh: () => void;
  onRecheck: (uid: string, region: string) => void;
  onDelete: (checkId: string) => void;
  onGoChecker: () => void;
}

export function HistoryView({
  t,
  lang,
  isSignedIn,
  loading,
  records,
  onSignIn,
  onRefresh,
  onRecheck,
  onDelete,
  onGoChecker,
}: HistoryViewProps) {
  if (!isSignedIn) {
    return (
      <section className="neon-panel rounded-2xl p-8 sm:p-12 text-center max-w-2xl mx-auto">
        <h2 className="font-display text-2xl font-bold text-white mb-2">
          {t.history.signInTitle}
        </h2>
        <p className="text-sm text-zinc-400 max-w-md mx-auto mb-6 leading-relaxed">
          {t.history.signInBody}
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

  return (
    <section className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
            {t.history.title}
          </h2>
          <p className="text-sm text-zinc-400 mt-1">{t.history.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="inline-flex items-center gap-2 self-start sm:self-auto rounded-lg border border-white/15 hover:border-purple-400/50 bg-white/5 px-3.5 py-2 text-xs font-medium text-zinc-100 whitespace-nowrap transition-colors cursor-pointer disabled:opacity-60"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          <span>{t.history.refresh}</span>
        </button>
      </div>

      <div className="neon-panel rounded-2xl overflow-hidden">
        {loading && records.length === 0 ? (
          <div className="divide-y divide-white/5">
            {[0, 1, 2, 3].map((row) => (
              <div key={row} className="h-14 px-6 flex items-center gap-4 animate-pulse">
                <div className="h-3.5 w-32 rounded bg-white/10" />
                <div className="h-3.5 w-24 rounded bg-white/5" />
                <div className="h-3.5 w-16 rounded bg-white/5 ms-auto" />
              </div>
            ))}
          </div>
        ) : records.length === 0 ? (
          <div className="p-10 text-center space-y-4">
            <h3 className="text-base font-semibold text-white">
              {t.history.emptyTitle}
            </h3>
            <p className="text-sm text-zinc-400 max-w-md mx-auto">
              {t.history.emptyBody}
            </p>
            <button
              type="button"
              onClick={onGoChecker}
              className="inline-flex items-center gap-2 rounded-lg bg-purple-600 hover:bg-purple-500 text-white px-4 py-2 text-xs font-semibold cursor-pointer"
            >
              <Search className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.history.emptyAction}</span>
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-purple-500/20 text-xs font-medium text-zinc-400">
                  <th className="py-3.5 px-5 text-start whitespace-nowrap">
                    {t.history.colPlayer}
                  </th>
                  <th className="py-3.5 px-4 text-start whitespace-nowrap">
                    {t.history.colUid}
                  </th>
                  <th className="py-3.5 px-4 text-start whitespace-nowrap">
                    {t.history.colRegion}
                  </th>
                  <th className="py-3.5 px-4 text-end whitespace-nowrap">
                    {t.history.colLevel}
                  </th>
                  <th className="py-3.5 px-4 text-start whitespace-nowrap">
                    {t.history.colAge}
                  </th>
                  <th className="py-3.5 px-4 text-start whitespace-nowrap">
                    {t.history.colChecked}
                  </th>
                  <th className="py-3.5 px-5 text-end whitespace-nowrap">
                    {t.history.colActions}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {records.map((rec) => {
                  const age =
                    rec.creationDateAvailable && rec.createAtUnix > 0
                      ? computeAgeFromUnix(rec.createAtUnix)
                      : null;
                  return (
                    <tr
                      key={rec.id}
                      className="hover:bg-purple-500/5 transition-colors"
                    >
                      <td className="py-3.5 px-5 font-medium text-white whitespace-nowrap">
                        {rec.nickname}
                      </td>
                      <td className="py-3.5 px-4 font-mono tabular-nums text-zinc-300 whitespace-nowrap">
                        {rec.playerUid}
                      </td>
                      <td className="py-3.5 px-4 text-zinc-300 whitespace-nowrap">
                        {rec.region}
                      </td>
                      <td className="py-3.5 px-4 font-mono tabular-nums text-end text-zinc-200 whitespace-nowrap">
                        {rec.level > 0 ? rec.level : '—'}
                      </td>
                      <td className="py-3.5 px-4 text-purple-200 tabular-nums whitespace-nowrap">
                        {age
                          ? `${age.years}y ${age.months}m ${age.days}d`
                          : t.history.unavailable}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-zinc-400 tabular-nums whitespace-nowrap">
                        {formatRelativeDateTime(rec.checkedAtMs, lang)}
                      </td>
                      <td className="py-3.5 px-5 text-end whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onRecheck(rec.playerUid, rec.region)}
                            className="inline-flex items-center gap-1 rounded border border-purple-500/35 hover:border-purple-400 px-2.5 py-1 text-xs font-medium text-purple-200 hover:text-white transition-colors cursor-pointer"
                          >
                            <Search className="h-3 w-3" aria-hidden="true" />
                            <span>{t.history.recheck}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onDelete(rec.id)}
                            aria-label={t.history.remove}
                            className="inline-flex h-7 w-7 items-center justify-center rounded border border-white/10 hover:border-red-400/50 text-zinc-400 hover:text-red-300 transition-colors cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
