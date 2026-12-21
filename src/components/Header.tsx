import type { User } from 'firebase/auth';
import { Check, ChevronDown, Globe, LogIn, LogOut, Menu, Moon, ShieldCheck, Sun, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { Lang, Translations } from '../lib/i18n';

export type ActiveTab = 'checker' | 'history' | 'saved' | 'about' | 'admin';

export type ThemeMode = 'dark' | 'light';

interface HeaderProps {
  t: Translations;
  lang: Lang;
  theme: ThemeMode;
  onToggleTheme: () => void;
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onSelectLang: (lang: Lang) => void;
  user: User | null;
  isAdmin?: boolean;
  authBusy: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
}

const LANG_OPTIONS: { code: Lang; label: string; shortLabel: string }[] = [
  { code: 'ar', label: 'العربية', shortLabel: 'AR' },
  { code: 'en', label: 'English', shortLabel: 'EN' },
];

export function Header({
  t,
  lang,
  theme,
  onToggleTheme,
  activeTab,
  onSelectTab,
  onSelectLang,
  user,
  isAdmin = false,
  authBusy,
  onSignIn,
  onSignOut,
}: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const langMenuRef = useRef<HTMLDivElement>(null);

  const navItems: { id: ActiveTab; label: string }[] = [
    { id: 'checker', label: t.nav.checker },
    { id: 'history', label: t.nav.history },
    { id: 'saved', label: t.nav.saved },
    { id: 'about', label: t.nav.about },
    ...(isAdmin ? [{ id: 'admin' as const, label: t.nav.admin }] : []),
  ];

  useEffect(() => {
    if (!langMenuOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (langMenuRef.current && !langMenuRef.current.contains(e.target as Node)) {
        setLangMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLangMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [langMenuOpen]);

  const handleNav = (id: ActiveTab) => {
    onSelectTab(id);
    setMobileOpen(false);
  };

  const handleChooseLang = (code: Lang) => {
    onSelectLang(code);
    setLangMenuOpen(false);
  };

  const currentShortLabel = lang === 'ar' ? 'العربية' : 'English';

  return (
    <header className="sticky top-0 z-40 border-b border-purple-500/20 bg-[#06050a]/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 sm:gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single-line brand wordmark */}
        <button
          type="button"
          onClick={() => handleNav('checker')}
          className="font-display text-base sm:text-lg font-bold tracking-wider text-white whitespace-nowrap shrink-0 hover:text-purple-300 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-400 rounded"
        >
          {t.brand}
        </button>

        {/* Zone 2: Clean single-line navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-6 text-sm font-medium"
        >
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            if (item.id === 'admin') {
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-400 ${
                    isActive
                      ? 'border-purple-400 bg-purple-600/30 text-white'
                      : 'border-purple-500/45 bg-purple-950/50 text-purple-200 hover:border-purple-400 hover:bg-purple-900/50 hover:text-white'
                  }`}
                >
                  <ShieldCheck className="h-3.5 w-3.5 text-purple-300 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              );
            }
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-400 rounded ${
                  isActive ? 'text-purple-300' : 'text-zinc-400 hover:text-white'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[21px] h-[2px] bg-gradient-to-r from-purple-600 via-purple-400 to-purple-600"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Theme toggle + Language dropdown picker (desktop & mobile) + primary auth action */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={
              theme === 'dark'
                ? lang === 'ar'
                  ? 'التبديل إلى الوضع الفاتح'
                  : 'Switch to light mode'
                : lang === 'ar'
                  ? 'التبديل إلى الوضع الليلي'
                  : 'Switch to dark mode'
            }
            title={
              theme === 'dark'
                ? lang === 'ar'
                  ? 'الوضع الفاتح'
                  : 'Light mode'
                : lang === 'ar'
                  ? 'الوضع الليلي'
                  : 'Dark mode'
            }
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-purple-500/35 bg-[#0e0a18] hover:border-purple-400/70 hover:bg-purple-950/50 text-zinc-100 shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-400"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4 text-amber-300" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4 text-purple-400" aria-hidden="true" />
            )}
          </button>

          <div ref={langMenuRef} className="relative">
            <button
              type="button"
              onClick={() => setLangMenuOpen((prev) => !prev)}
              aria-haspopup="menu"
              aria-expanded={langMenuOpen}
              aria-label={lang === 'ar' ? 'اختر اللغة' : 'Select language'}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-purple-500/35 bg-[#0e0a18] hover:border-purple-400/70 hover:bg-purple-950/50 px-2.5 sm:px-3 text-xs font-semibold text-zinc-100 whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-400"
            >
              <Globe className="h-3.5 w-3.5 text-purple-400 shrink-0" aria-hidden="true" />
              <span>{currentShortLabel}</span>
              <ChevronDown
                className={`h-3.5 w-3.5 text-zinc-400 shrink-0 transition-transform ${
                  langMenuOpen ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </button>

            {langMenuOpen && (
              <div
                role="menu"
                aria-label={lang === 'ar' ? 'اللغات المتاحة' : 'Available languages'}
                className="absolute right-0 mt-2 w-40 rounded-xl border border-purple-500/35 bg-[#0d0a16] p-1.5 shadow-[0_14px_38px_rgba(0,0,0,0.75)] z-50"
              >
                {LANG_OPTIONS.map((option) => {
                  const selected = lang === option.code;
                  return (
                    <button
                      key={option.code}
                      type="button"
                      role="menuitemradio"
                      aria-checked={selected}
                      onClick={() => handleChooseLang(option.code)}
                      className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                        selected
                          ? 'bg-purple-600/25 text-purple-200'
                          : 'text-zinc-300 hover:bg-white/8 hover:text-white'
                      }`}
                    >
                      <span>{option.label}</span>
                      {selected ? (
                        <Check className="h-3.5 w-3.5 text-purple-300 shrink-0" aria-hidden="true" />
                      ) : (
                        <span className="font-mono text-[10px] text-zinc-500">
                          {option.shortLabel}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {user ? (
            <div className="hidden md:flex items-center gap-3">
              <button
                type="button"
                onClick={onSignOut}
                disabled={authBusy}
                className="inline-flex items-center gap-2 rounded-lg border border-purple-500/35 bg-purple-950/35 hover:bg-purple-900/45 px-3.5 py-2 text-xs font-semibold text-purple-100 whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:opacity-60"
              >
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName || 'User'}
                    referrerPolicy="no-referrer"
                    className="h-5 w-5 rounded-full object-cover"
                  />
                ) : null}
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.nav.signOut}</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              disabled={authBusy}
              className="hidden md:inline-flex items-center gap-2 rounded-lg bg-purple-600 hover:bg-purple-500 text-white px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0 neon-glow-button transition-all cursor-pointer disabled:opacity-60"
            >
              <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.nav.signIn}</span>
            </button>
          )}

          {/* Mobile menu toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
            className="md:hidden inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-zinc-200 hover:border-purple-400/50 hover:text-white cursor-pointer"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation sheet */}
      {mobileOpen && (
        <div className="md:hidden border-t border-purple-500/20 bg-[#0b0813] px-4 py-4 space-y-2">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            if (item.id === 'admin') {
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.id)}
                  className={`flex w-full items-center gap-2 rounded-lg border px-3 py-2.5 text-sm font-semibold transition-colors cursor-pointer ${
                    isActive
                      ? 'border-purple-400 bg-purple-600/30 text-white'
                      : 'border-purple-500/40 bg-purple-950/45 text-purple-200 hover:bg-purple-900/50 hover:text-white'
                  }`}
                >
                  <ShieldCheck className="h-4 w-4 text-purple-300 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              );
            }
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-purple-600/20 text-purple-200'
                    : 'text-zinc-300 hover:bg-white/5 hover:text-white'
                }`}
              >
                {item.label}
              </button>
            );
          })}

          <div className="pt-2 mt-2 border-t border-white/10 flex flex-col gap-2">
            {user ? (
              <button
                type="button"
                onClick={() => {
                  onSignOut();
                  setMobileOpen(false);
                }}
                disabled={authBusy}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-purple-500/40 bg-purple-950/40 px-4 py-2.5 text-sm font-semibold text-purple-100 cursor-pointer"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span>{t.nav.signOut}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onSignIn();
                  setMobileOpen(false);
                }}
                disabled={authBusy}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-purple-600 hover:bg-purple-500 px-4 py-2.5 text-sm font-semibold text-white cursor-pointer"
              >
                <LogIn className="h-4 w-4" aria-hidden="true" />
                <span>{t.nav.signIn}</span>
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
