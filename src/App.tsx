import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  AlertTriangle,
  Loader2,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AboutSection } from './components/AboutSection';
import { AccountResultCard } from './components/AccountResultCard';
import { AdminDashboard } from './components/AdminDashboard';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header, type ActiveTab, type ThemeMode } from './components/Header';
import { HistoryView } from './components/HistoryView';
import { SavedView } from './components/SavedView';
import { auth, signInWithGoogle, signOutUser } from './lib/firebase';
import {
  deleteAccountCheck,
  deleteSavedAccount,
  ensureUserProfile,
  listAccountChecks,
  listSavedAccounts,
  PLAYER_UID_PATTERN,
  recordAccountCheck,
  saveAccountBookmark,
  updateSavedAccountNote,
  updateUserPreferredLang,
} from './lib/firestoreRepo';
import { TRANSLATIONS, type Lang } from './lib/i18n';
import {
  SUPPORTED_REGIONS,
  type AccountCheckRecord,
  type AccountLookupResponse,
  type AdminAdSenseConfig,
  type AdminOverviewResponse,
  type AdminSiteSettings,
  type AdminSocialLinksConfig,
  type AdminTextOverrides,
  type AdminThemeConfig,
  type FreeFireAccountResult,
  type ProviderDiagnostic,
  type PublicSiteConfig,
  type RegionOption,
  type SavedAccountRecord,
} from './types/account';

import heroBackdropImg from './assets/images/karizma_cyber_hero_1797749234825.jpg';
import siteBackdropImg from './assets/images/karizma_site_backdrop_1797817149589.jpg';

interface LookupErrorState {
  code: 'NOT_FOUND' | 'PROVIDER_UNAVAILABLE' | 'RATE_LIMITED' | 'INVALID_UID';
  message: string;
  attemptedProviders: string[];
  diagnostics?: ProviderDiagnostic[];
}

function getInitialLang(): Lang {
  try {
    const stored = window.localStorage.getItem('karizma_ff_lang');
    if (stored === 'ar' || stored === 'en') return stored;
  } catch {
    // Ignore storage access errors
  }
  return 'en';
}

function getInitialTheme(): ThemeMode {
  try {
    const stored = window.localStorage.getItem('karizma_ff_theme');
    if (stored === 'light' || stored === 'dark') return stored;
  } catch {
    // Ignore storage access errors
  }
  return 'dark';
}

function AppContent() {
  const [lang, setLang] = useState<Lang>(getInitialLang);
  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme);
  const [activeTab, setActiveTab] = useState<ActiveTab>('checker');

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [profileReady, setProfileReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);

  const [uidInput, setUidInput] = useState('');
  const [regionInput, setRegionInput] = useState<RegionOption>('AUTO');
  const [validationError, setValidationError] = useState<string | null>(null);

  const [checking, setChecking] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [result, setResult] = useState<FreeFireAccountResult | null>(null);
  const [lookupError, setLookupError] = useState<LookupErrorState | null>(null);

  const [historyRecords, setHistoryRecords] = useState<AccountCheckRecord[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [savedRecords, setSavedRecords] = useState<SavedAccountRecord[]>([]);
  const [savedLoading, setSavedLoading] = useState(false);
  const [savingBookmark, setSavingBookmark] = useState(false);

  const [isAdmin, setIsAdmin] = useState(false);
  const [adminData, setAdminData] = useState<AdminOverviewResponse | null>(null);
  const [adminLoading, setAdminLoading] = useState(false);
  const [adminError, setAdminError] = useState<string | null>(null);
  const [siteConfig, setSiteConfig] = useState<PublicSiteConfig | null>(null);
  const [bannerError, setBannerError] = useState<string | null>(null);
  const [heroFailed, setHeroFailed] = useState(false);
  const [siteBgFailed, setSiteBgFailed] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const autoRanDeepLink = useRef(false);
  const requestedAdminUrlRef = useRef(
    typeof window !== 'undefined' &&
      (window.location.pathname === '/admin' ||
        new URLSearchParams(window.location.search).get('view') === 'admin'),
  );

  const baseT = TRANSLATIONS[lang];
  const textOverrides = siteConfig?.texts;
  const t = {
    ...baseT,
    brand: textOverrides?.brand || baseT.brand,
    hero: {
      ...baseT.hero,
      eyebrow:
        (lang === 'ar' ? textOverrides?.heroEyebrowAr : textOverrides?.heroEyebrowEn) ||
        baseT.hero.eyebrow,
      title:
        (lang === 'ar' ? textOverrides?.heroTitleAr : textOverrides?.heroTitleEn) ||
        baseT.hero.title,
      subtitle:
        (lang === 'ar' ? textOverrides?.heroSubtitleAr : textOverrides?.heroSubtitleEn) ||
        baseT.hero.subtitle,
      checkButton:
        (lang === 'ar' ? textOverrides?.checkButtonAr : textOverrides?.checkButtonEn) ||
        baseT.hero.checkButton,
    },
    footer: {
      ...baseT.footer,
      copyright:
        (lang === 'ar' ? textOverrides?.footerTextAr : textOverrides?.footerTextEn) ||
        baseT.footer.copyright,
    },
  };

  // Sync HTML lang attribute & font while keeping site layout direction fixed (LTR)
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = 'ltr';
    try {
      window.localStorage.setItem('karizma_ff_lang', lang);
    } catch {
      // Ignore storage access errors
    }
  }, [lang]);

  // Sync Dark / Light theme preference
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
    try {
      window.localStorage.setItem('karizma_ff_theme', theme);
    } catch {
      // Ignore storage access errors
    }
  }, [theme]);

  const fetchAdminOverview = useCallback(
    async (targetUser: User | null) => {
      if (!targetUser) return;
      setAdminLoading(true);
      setAdminError(null);
      try {
        const token = await targetUser.getIdToken();
        const res = await fetch('/api/admin/overview', {
          cache: 'no-store',
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) {
          if (res.status === 401 || res.status === 403) {
            setIsAdmin(false);
            setAdminData(null);
            setActiveTab((prev) => (prev === 'admin' ? 'checker' : prev));
            return;
          }
          setAdminError(t.admin.loadError);
          return;
        }
        const payload = (await res.json()) as AdminOverviewResponse;
        if (payload?.ok && Array.isArray(payload.providers)) {
          setAdminData(payload);
        } else {
          setAdminError(t.admin.loadError);
        }
      } catch {
        setAdminError(t.admin.loadError);
      } finally {
        setAdminLoading(false);
      }
    },
    [t.admin.loadError],
  );

  // Fetch non-sensitive public display config once on mount
  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const res = await fetch('/api/site-config', { cache: 'no-store' });
        if (!res.ok) return;
        const payload = (await res.json()) as Partial<PublicSiteConfig> & { ok?: boolean };
        if (active && payload?.ok) {
          setSiteConfig({
            maintenanceMode: Boolean(payload.maintenanceMode),
            announcementEn: typeof payload.announcementEn === 'string' ? payload.announcementEn : '',
            announcementAr: typeof payload.announcementAr === 'string' ? payload.announcementAr : '',
            adsense: {
              enabled: Boolean(payload.adsense?.enabled),
              clientId: payload.adsense?.clientId,
              topSlotId: payload.adsense?.topSlotId,
              resultSlotId: payload.adsense?.resultSlotId,
            },
            theme: payload.theme,
            texts: payload.texts,
            socials: payload.socials,
          });
        }
      } catch {
        // Keep app usable even if config request fails
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // Apply admin-configured colors live via CSS custom properties (leaves defaults untouched)
  useEffect(() => {
    const customTheme = siteConfig?.theme;
    const root = document.documentElement;
    if (!customTheme) {
      root.removeAttribute('data-custom-theme');
      return;
    }
    const isHex = (v: string) => /^#[0-9a-fA-F]{6}$/.test(v);
    const accent = isHex(customTheme.accentColor) ? customTheme.accentColor.toLowerCase() : '#9333ea';
    const glow = isHex(customTheme.accentGlowColor) ? customTheme.accentGlowColor.toLowerCase() : '#a855f7';
    const bg = isHex(customTheme.backgroundColor) ? customTheme.backgroundColor.toLowerCase() : '#06050a';

    root.style.setProperty('--site-accent', accent);
    root.style.setProperty('--site-accent-glow', glow);
    root.style.setProperty('--site-bg', bg);

    const isDefault =
      accent === '#9333ea' && glow === '#a855f7' && bg === '#06050a';
    if (isDefault) {
      root.removeAttribute('data-custom-theme');
    } else {
      root.setAttribute('data-custom-theme', 'true');
    }
  }, [siteConfig?.theme]);

  // Safely load AdSense script only when enabled with a validated publisher client ID
  useEffect(() => {
    const clientId = siteConfig?.adsense?.clientId?.trim() || '';
    if (!siteConfig?.adsense?.enabled || !/^ca-pub-\d{10,20}$/.test(clientId)) {
      return;
    }
    const scriptId = 'karizma-adsense-script';
    if (document.getElementById(scriptId)) {
      return;
    }
    const script = document.createElement('script');
    script.id = scriptId;
    script.async = true;
    script.crossOrigin = 'anonymous';
    script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(clientId)}`;
    document.head.appendChild(script);
  }, [siteConfig?.adsense?.enabled, siteConfig?.adsense?.clientId]);

  const handleSaveAdSense = useCallback(
    async (config: AdminAdSenseConfig): Promise<{ ok: boolean; message?: string }> => {
      if (!auth.currentUser) {
        return { ok: false, message: 'Authentication required.' };
      }
      try {
        const token = await auth.currentUser.getIdToken();
        const res = await fetch('/api/admin/adsense', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(config),
        });
        const payload = (await res.json()) as {
          ok?: boolean;
          message?: string;
          adsense?: AdminAdSenseConfig;
        };
        if (!res.ok || !payload.ok || !payload.adsense) {
          return { ok: false, message: payload.message || 'Unable to save AdSense settings.' };
        }
        const saved = payload.adsense;
        setAdminData((prev) => (prev ? { ...prev, adsense: saved } : prev));
        setSiteConfig((prev) =>
          prev
            ? {
                ...prev,
                adsense:
                  saved.enabled && saved.clientId
                    ? {
                        enabled: true,
                        clientId: saved.clientId,
                        topSlotId: saved.topSlotId,
                        resultSlotId: saved.resultSlotId,
                      }
                    : { enabled: false },
              }
            : prev,
        );
        return { ok: true };
      } catch {
        return { ok: false, message: 'Network error while saving AdSense settings.' };
      }
    },
    [],
  );

  const handleSaveSettings = useCallback(
    async (settings: AdminSiteSettings): Promise<{ ok: boolean; message?: string }> => {
      if (!auth.currentUser) {
        return { ok: false, message: 'Authentication required.' };
      }
      try {
        const token = await auth.currentUser.getIdToken();
        const res = await fetch('/api/admin/settings', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(settings),
        });
        const payload = (await res.json()) as {
          ok?: boolean;
          message?: string;
          settings?: AdminSiteSettings;
        };
        if (!res.ok || !payload.ok || !payload.settings) {
          return { ok: false, message: payload.message || 'Unable to save website settings.' };
        }
        const saved = payload.settings;
        setAdminData((prev) => (prev ? { ...prev, settings: saved } : prev));
        setSiteConfig((prev) =>
          prev
            ? {
                ...prev,
                maintenanceMode: saved.maintenanceMode,
                announcementEn: saved.announcementEn,
                announcementAr: saved.announcementAr,
              }
            : prev,
        );
        return { ok: true };
      } catch {
        return { ok: false, message: 'Network error while saving website settings.' };
      }
    },
    [],
  );

  const handleSaveTheme = useCallback(
    async (themeConfig: AdminThemeConfig): Promise<{ ok: boolean; message?: string }> => {
      if (!auth.currentUser) {
        return { ok: false, message: 'Authentication required.' };
      }
      try {
        const token = await auth.currentUser.getIdToken();
        const res = await fetch('/api/admin/theme', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(themeConfig),
        });
        const payload = (await res.json()) as {
          ok?: boolean;
          message?: string;
          theme?: AdminThemeConfig;
        };
        if (!res.ok || !payload.ok || !payload.theme) {
          return { ok: false, message: payload.message || 'Unable to save colors.' };
        }
        const saved = payload.theme;
        setAdminData((prev) => (prev ? { ...prev, theme: saved } : prev));
        setSiteConfig((prev) =>
          prev
            ? { ...prev, theme: saved }
            : {
                maintenanceMode: false,
                announcementEn: '',
                announcementAr: '',
                adsense: { enabled: false },
                theme: saved,
              },
        );
        return { ok: true };
      } catch {
        return { ok: false, message: 'Network error while saving colors.' };
      }
    },
    [],
  );

  const handleSaveTexts = useCallback(
    async (textsConfig: AdminTextOverrides): Promise<{ ok: boolean; message?: string }> => {
      if (!auth.currentUser) {
        return { ok: false, message: 'Authentication required.' };
      }
      try {
        const token = await auth.currentUser.getIdToken();
        const res = await fetch('/api/admin/texts', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(textsConfig),
        });
        const payload = (await res.json()) as {
          ok?: boolean;
          message?: string;
          texts?: AdminTextOverrides;
        };
        if (!res.ok || !payload.ok || !payload.texts) {
          return { ok: false, message: payload.message || 'Unable to save texts.' };
        }
        const saved = payload.texts;
        setAdminData((prev) => (prev ? { ...prev, texts: saved } : prev));
        setSiteConfig((prev) =>
          prev
            ? { ...prev, texts: saved }
            : {
                maintenanceMode: false,
                announcementEn: '',
                announcementAr: '',
                adsense: { enabled: false },
                texts: saved,
              },
        );
        return { ok: true };
      } catch {
        return { ok: false, message: 'Network error while saving texts.' };
      }
    },
    [],
  );

  const handleSaveSocials = useCallback(
    async (socialsConfig: AdminSocialLinksConfig): Promise<{ ok: boolean; message?: string }> => {
      if (!auth.currentUser) {
        return { ok: false, message: 'Authentication required.' };
      }
      try {
        const token = await auth.currentUser.getIdToken();
        const res = await fetch('/api/admin/socials', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(socialsConfig),
        });
        const payload = (await res.json()) as {
          ok?: boolean;
          message?: string;
          socials?: AdminSocialLinksConfig;
        };
        if (!res.ok || !payload.ok || !payload.socials) {
          return { ok: false, message: payload.message || 'Unable to save social links.' };
        }
        const saved = payload.socials;
        setAdminData((prev) => (prev ? { ...prev, socials: saved } : prev));
        setSiteConfig((prev) =>
          prev
            ? { ...prev, socials: saved }
            : {
                maintenanceMode: false,
                announcementEn: '',
                announcementAr: '',
                adsense: { enabled: false },
                socials: saved,
              },
        );
        return { ok: true };
      } catch {
        return { ok: false, message: 'Network error while saving social links.' };
      }
    },
    [],
  );

  const handleResetStats = useCallback(async () => {
    if (!auth.currentUser) return;
    try {
      const token = await auth.currentUser.getIdToken();
      const res = await fetch('/api/admin/stats/reset', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return;
      const payload = (await res.json()) as Partial<AdminOverviewResponse> & { ok?: boolean };
      if (payload.ok && payload.stats) {
        setAdminData((prev) =>
          prev
            ? {
                ...prev,
                startedAtIso: payload.startedAtIso || prev.startedAtIso,
                stats: payload.stats!,
              }
            : prev,
        );
      }
    } catch {
      setAdminError(t.admin.loadError);
    }
  }, [t.admin.loadError]);

  const loadUserCollections = useCallback(async (userId: string) => {
    setHistoryLoading(true);
    setSavedLoading(true);
    try {
      const [checks, saved] = await Promise.all([
        listAccountChecks(userId, 30),
        listSavedAccounts(userId, 50),
      ]);
      setHistoryRecords(checks);
      setSavedRecords(saved);
    } catch {
      // Errors are logged by handleFirestoreError; surface concise banner
      setBannerError(
        lang === 'ar'
          ? 'تعذّر تحميل بياناتك المحفوظة الآن.'
          : 'Unable to load your saved data right now.',
      );
    } finally {
      setHistoryLoading(false);
      setSavedLoading(false);
    }
  }, [lang]);

  // Firebase Auth readiness gate
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      setProfileReady(false);

      if (!nextUser) {
        setHistoryRecords([]);
        setSavedRecords([]);
        setIsAdmin(false);
        setAdminData(null);
        setAdminError(null);
        setActiveTab((prev) => (prev === 'admin' ? 'checker' : prev));
        if (requestedAdminUrlRef.current) {
          requestedAdminUrlRef.current = false;
          window.history.replaceState({}, '', '/');
          setBannerError(
            getInitialLang() === 'ar'
              ? 'الوصول إلى لوحة التحكم مقتصر على مسؤول الموقع المصرح له فقط.'
              : 'Access to the Admin Control Panel is restricted to the authorized administrator.',
          );
        }
        return;
      }

      // Check admin status strictly via server-side Firebase ID token verification
      void (async () => {
        try {
          const token = await nextUser.getIdToken();
          const res = await fetch('/api/admin/session', {
            cache: 'no-store',
            headers: { Authorization: `Bearer ${token}` },
          });
          if (res.ok) {
            const payload = (await res.json()) as { isAdmin?: boolean };
            if (payload.isAdmin === true) {
              setIsAdmin(true);
              if (requestedAdminUrlRef.current) {
                requestedAdminUrlRef.current = false;
                setActiveTab('admin');
              }
              void fetchAdminOverview(nextUser);
              return;
            }
          }
        } catch {
          // Treat verification errors as non-admin
        }
        setIsAdmin(false);
        setAdminData(null);
        setActiveTab((prev) => (prev === 'admin' ? 'checker' : prev));
        if (requestedAdminUrlRef.current) {
          requestedAdminUrlRef.current = false;
          window.history.replaceState({}, '', '/');
          setBannerError(
            getInitialLang() === 'ar'
              ? 'الوصول إلى لوحة التحكم مقتصر على مسؤول الموقع المصرح له فقط.'
              : 'Access to the Admin Control Panel is restricted to the authorized administrator.',
          );
        }
      })();

      try {
        const profile = await ensureUserProfile(nextUser, getInitialLang());
        setProfileReady(true);
        if (profile.preferredLang === 'ar' || profile.preferredLang === 'en') {
          setLang(profile.preferredLang);
        }
        await loadUserCollections(nextUser.uid);
      } catch {
        setBannerError(
          lang === 'ar'
            ? 'تعذّر مزامنة ملفك الشخصي مع قاعدة البيانات.'
            : 'Unable to sync your profile with the database.',
        );
      }
    });
    return unsubscribe;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSelectLang = async (nextLang: Lang) => {
    if (nextLang === lang) return;
    setLang(nextLang);
    if (user && profileReady) {
      try {
        await updateUserPreferredLang(user.uid, nextLang);
      } catch {
        // Language still updates locally
      }
    }
  };

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const handleSignIn = async () => {
    setAuthBusy(true);
    setBannerError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      const code =
        err && typeof err === 'object' && 'code' in err
          ? String((err as { code: unknown }).code)
          : '';
      if (code !== 'auth/popup-closed-by-user') {
        setBannerError(
          lang === 'ar'
            ? 'تعذّر تسجيل الدخول عبر Google. يرجى المحاولة مرة أخرى.'
            : 'Google Sign-in could not be completed. Please try again.',
        );
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    setAuthBusy(true);
    try {
      await signOutUser();
    } finally {
      setAuthBusy(false);
    }
  };

  const runAccountLookup = useCallback(
    async (rawUid: string, rawRegion: RegionOption, forceRefresh = false) => {
      const cleanUid = rawUid.trim();
      setValidationError(null);
      setBannerError(null);

      if (!PLAYER_UID_PATTERN.test(cleanUid)) {
        setValidationError(t.hero.invalidUid);
        return;
      }

      setActiveTab('checker');
      if (forceRefresh) {
        setRefreshing(true);
      } else {
        setChecking(true);
        setResult(null);
        setLookupError(null);
      }

      try {
        const headers: Record<string, string> = {};
        if (isAdmin && auth.currentUser) {
          try {
            const token = await auth.currentUser.getIdToken();
            headers.Authorization = `Bearer ${token}`;
          } catch {
            // Continue as standard lookup if token refresh fails
          }
        }
        const res = await fetch(
          `/api/account?uid=${encodeURIComponent(cleanUid)}&region=${encodeURIComponent(
            rawRegion,
          )}&refresh=1`,
          { cache: 'no-store', headers },
        );
        const data = (await res.json()) as AccountLookupResponse;

        if (res.ok && data.ok && data.account) {
          if (data.account.uid !== cleanUid) {
            setLookupError({
              code: 'PROVIDER_UNAVAILABLE',
              message:
                lang === 'ar'
                  ? 'أعاد المزود بيانات لمعرّف UID مختلف. تم رفض الاستجابة لحماية الدقة.'
                  : 'The provider returned data for a different UID. Response discarded for accuracy.',
              attemptedProviders: Array.isArray(data.attemptedProviders)
                ? data.attemptedProviders
                : [],
            });
            return;
          }
          setResult(data.account);
          setLookupError(null);

          // Automatically persist verified check to Firestore if signed in
          if (auth.currentUser && profileReady && !forceRefresh) {
            try {
              await recordAccountCheck(auth.currentUser.uid, data.account);
              const refreshed = await listAccountChecks(auth.currentUser.uid, 30);
              setHistoryRecords(refreshed);
            } catch {
              // Do not block displaying verified result if history write fails
            }
          }
          return;
        }

        setLookupError({
          code: data.code || 'PROVIDER_UNAVAILABLE',
          message:
            data.message ||
            'Account data is currently unavailable. No fake data was generated.',
          attemptedProviders: Array.isArray(data.attemptedProviders)
            ? data.attemptedProviders
            : [],
          diagnostics: Array.isArray(data.diagnostics) ? data.diagnostics : undefined,
        });
      } catch {
        setLookupError({
          code: 'PROVIDER_UNAVAILABLE',
          message:
            lang === 'ar'
              ? 'تعذّر الاتصال بالخادم حالياً. لم يتم توليد أي بيانات مزيفة.'
              : 'Could not reach the lookup server. No fake or estimated data was generated.',
          attemptedProviders: [],
        });
      } finally {
        setChecking(false);
        setRefreshing(false);
      }
    },
    [isAdmin, lang, profileReady, t.hero.invalidUid],
  );

  // Support shareable ?uid=...&region=... links
  useEffect(() => {
    if (autoRanDeepLink.current) return;
    const params = new URLSearchParams(window.location.search);
    const paramUid = params.get('uid')?.replace(/\D/g, '') || '';
    const paramRegion = (params.get('region')?.toUpperCase() || 'AUTO') as RegionOption;
    if (paramUid && PLAYER_UID_PATTERN.test(paramUid)) {
      autoRanDeepLink.current = true;
      const validRegion = SUPPORTED_REGIONS.includes(paramRegion) ? paramRegion : 'AUTO';
      setUidInput(paramUid);
      setRegionInput(validRegion);
      void runAccountLookup(paramUid, validRegion);
    }
  }, [runAccountLookup]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runAccountLookup(uidInput, regionInput);
  };

  const handleClear = () => {
    setUidInput('');
    setValidationError(null);
    setLookupError(null);
    setResult(null);
    inputRef.current?.focus();
  };

  const handleRecheckFromList = (uid: string, region: string) => {
    const upper = region.toUpperCase() as RegionOption;
    const nextRegion = SUPPORTED_REGIONS.includes(upper) ? upper : 'AUTO';
    setUidInput(uid);
    setRegionInput(nextRegion);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    void runAccountLookup(uid, nextRegion);
  };

  const isCurrentSaved = Boolean(
    result && savedRecords.some((r) => r.playerUid === result.uid),
  );

  const handleToggleSave = async () => {
    if (!result || !user || !profileReady) return;
    setSavingBookmark(true);
    setBannerError(null);
    try {
      if (isCurrentSaved) {
        await deleteSavedAccount(user.uid, result.uid);
      } else {
        await saveAccountBookmark(user.uid, result, '');
      }
      const updated = await listSavedAccounts(user.uid, 50);
      setSavedRecords(updated);
    } catch {
      setBannerError(
        lang === 'ar'
          ? 'تعذّر تحديث الحسابات المحفوظة.'
          : 'Could not update saved accounts.',
      );
    } finally {
      setSavingBookmark(false);
    }
  };

  const handleDeleteCheck = async (checkId: string) => {
    if (!user) return;
    try {
      await deleteAccountCheck(user.uid, checkId);
      setHistoryRecords((prev) => prev.filter((r) => r.id !== checkId));
    } catch {
      setBannerError(
        lang === 'ar' ? 'تعذّر حذف السجل.' : 'Could not remove history item.',
      );
    }
  };

  const handleSaveNote = async (playerUid: string, note: string) => {
    if (!user) return;
    await updateSavedAccountNote(user.uid, playerUid, note);
    setSavedRecords((prev) =>
      prev.map((r) => (r.playerUid === playerUid ? { ...r, note } : r)),
    );
  };

  const handleDeleteSaved = async (playerUid: string) => {
    if (!user) return;
    try {
      await deleteSavedAccount(user.uid, playerUid);
      setSavedRecords((prev) => prev.filter((r) => r.playerUid !== playerUid));
    } catch {
      setBannerError(
        lang === 'ar' ? 'تعذّر حذف الحساب المحفوظ.' : 'Could not remove saved account.',
      );
    }
  };

  const handleRefreshHistory = async () => {
    if (!user) return;
    setHistoryLoading(true);
    try {
      const checks = await listAccountChecks(user.uid, 30);
      setHistoryRecords(checks);
    } finally {
      setHistoryLoading(false);
    }
  };

  const errorHeading =
    lookupError?.code === 'NOT_FOUND'
      ? t.error.titleNotFound
      : lookupError?.code === 'RATE_LIMITED'
        ? t.error.titleRateLimited
        : t.error.titleUnavailable;

  return (
    <div className="relative min-h-screen flex flex-col bg-[#06050a] text-[#f3effb]">
      {/* Unified full-site cyberpunk ambient background (dark calm center for maximum readability) */}
      <div
        aria-hidden="true"
        className="site-bg-layer pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#06050a]"
      >
        {!siteBgFailed && (
          <img
            src={siteBackdropImg}
            alt=""
            aria-hidden="true"
            onError={() => setSiteBgFailed(true)}
            className="site-bg-image h-full w-full object-cover object-center opacity-85 transition-opacity duration-300"
          />
        )}
        {/* Subtle readability veil keeping center crisp and calm behind all data & cards */}
        <div className="site-bg-veil absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(6,5,10,0.42)_0%,rgba(6,5,10,0.68)_100%)] transition-colors duration-300" />
        {/* Faint atmospheric grid texture fading smoothly into the center */}
        <div
          className="site-bg-grid absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(168,85,247,0.6) 1px, transparent 1px), linear-gradient(to bottom, rgba(168,85,247,0.6) 1px, transparent 1px)',
            backgroundSize: '64px 64px',
            maskImage:
              'radial-gradient(ellipse at center, transparent 30%, black 100%)',
            WebkitMaskImage:
              'radial-gradient(ellipse at center, transparent 30%, black 100%)',
          }}
        />
      </div>

      <div className="relative z-10 flex min-h-screen flex-col">
        <Header
          t={t}
          lang={lang}
          theme={theme}
          onToggleTheme={handleToggleTheme}
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          onSelectLang={(next) => void handleSelectLang(next)}
          user={authReady ? user : null}
          isAdmin={isAdmin}
          authBusy={authBusy}
          onSignIn={() => void handleSignIn()}
          onSignOut={() => void handleSignOut()}
        />

        {(lang === 'ar'
          ? siteConfig?.announcementAr
          : siteConfig?.announcementEn) && (
          <div className="border-b border-purple-500/30 bg-purple-950/60 backdrop-blur-sm px-4 py-2 text-center text-xs font-medium text-purple-100">
            {lang === 'ar' ? siteConfig?.announcementAr : siteConfig?.announcementEn}
          </div>
        )}

        {bannerError && (
          <div
            role="alert"
            className="border-b border-red-500/30 bg-red-950/60 backdrop-blur-sm px-4 py-2.5 text-center text-xs text-red-200 flex items-center justify-center gap-3"
          >
            <span>{bannerError}</span>
            <button
              type="button"
              onClick={() => setBannerError(null)}
              aria-label="Dismiss alert"
              className="text-red-300 hover:text-white cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        <main className="flex-1">
          {activeTab === 'checker' && siteConfig?.maintenanceMode && !isAdmin && (
            <div
              role="status"
              className="border-b border-amber-500/30 bg-amber-950/50 backdrop-blur-sm px-4 py-2.5 text-center text-xs font-medium text-amber-200"
            >
              {lang === 'ar'
                ? 'الموقع في وضع الصيانة المجدولة حالياً. قد تتوقف عمليات الفحص مؤقتاً.'
                : 'The website is currently in scheduled maintenance mode. Account lookups are temporarily paused.'}
            </div>
          )}
          {/* Hero Lookup Band — always visible on Checker tab */}
          {activeTab === 'checker' && (
            <section className="relative overflow-hidden border-b border-purple-500/15">
              {/* Generated Cyberpunk Black & Neon Purple Hero Backdrop */}
              {!heroFailed && (
                <img
                  src={heroBackdropImg}
                  alt=""
                  aria-hidden="true"
                  onError={() => setHeroFailed(true)}
                  className="hero-bg-image pointer-events-none absolute inset-0 h-full w-full object-cover opacity-40 transition-opacity duration-300"
                />
              )}
              <div
                aria-hidden="true"
                className="hero-bg-gradient pointer-events-none absolute inset-0 bg-gradient-to-b from-[#06050a]/60 via-[#06050a]/72 to-transparent"
              />
              <div
                aria-hidden="true"
                className="hero-bg-radial pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(168,85,247,0.16)_0%,transparent_65%)]"
              />

            <div className="relative mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 pt-14 pb-16 sm:pt-20 sm:pb-20 text-center">
              <p className="font-display text-xs font-semibold tracking-[0.22em] text-purple-300 mb-3">
                {t.hero.eyebrow}
              </p>

              <h1
                className="font-display text-3xl sm:text-5xl lg:text-[54px] font-bold tracking-tight text-white neon-glow-text leading-tight mx-auto max-w-3xl"
                style={{ textWrap: 'balance' }}
              >
                {t.hero.title}
              </h1>

              <p className="mt-4 text-base sm:text-lg text-zinc-300 max-w-xl mx-auto leading-relaxed">
                {t.hero.subtitle}
              </p>

              {/* Lookup Form */}
              <form
                onSubmit={handleSubmit}
                noValidate
                className="mt-10 neon-panel rounded-2xl p-4 sm:p-5 text-start"
              >
                <div className="grid grid-cols-1 sm:grid-cols-[1fr_180px_auto] gap-3 items-end">
                  <div>
                    <label
                      htmlFor="ff-uid-input"
                      className="block text-xs font-medium text-zinc-300 mb-1.5"
                    >
                      {t.hero.uidLabel}
                    </label>
                    <div className="relative">
                      <input
                        ref={inputRef}
                        id="ff-uid-input"
                        type="text"
                        inputMode="numeric"
                        autoComplete="off"
                        maxLength={15}
                        value={uidInput}
                        onChange={(e) => {
                          const digitsOnly = e.target.value.replace(/\D/g, '');
                          setUidInput(digitsOnly);
                          if (validationError) setValidationError(null);
                        }}
                        placeholder={t.hero.uidPlaceholder}
                        className="w-full h-12 rounded-xl border border-purple-500/30 focus:border-purple-400 bg-[#09070f] px-4 pe-10 font-mono text-base text-white placeholder:text-zinc-500 tabular-nums focus:outline-none focus:ring-2 focus:ring-purple-500/30 transition-colors"
                      />
                      {uidInput && (
                        <button
                          type="button"
                          onClick={handleClear}
                          aria-label={t.hero.clearButton}
                          className="absolute inset-y-0 end-0 flex items-center px-3 text-zinc-400 hover:text-white cursor-pointer"
                        >
                          <X className="h-4 w-4" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="ff-region-select"
                      className="block text-xs font-medium text-zinc-300 mb-1.5"
                    >
                      {t.hero.regionLabel}
                    </label>
                    <select
                      id="ff-region-select"
                      value={regionInput}
                      onChange={(e) =>
                        setRegionInput(e.target.value as RegionOption)
                      }
                      className="w-full h-12 rounded-xl border border-purple-500/30 focus:border-purple-400 bg-[#09070f] px-3.5 text-sm font-medium text-white focus:outline-none focus:ring-2 focus:ring-purple-500/30 cursor-pointer"
                    >
                      {SUPPORTED_REGIONS.map((region) => (
                        <option key={region} value={region} className="bg-[#0c0914]">
                          {region === 'AUTO' ? t.hero.autoRegion : region}
                        </option>
                      ))}
                    </select>
                  </div>

                  <button
                    type="submit"
                    disabled={checking}
                    className="h-12 inline-flex items-center justify-center gap-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white px-6 text-sm font-semibold neon-glow-button whitespace-nowrap shrink-0 transition-all cursor-pointer disabled:opacity-65"
                  >
                    {checking ? (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <Search className="h-4 w-4" aria-hidden="true" />
                    )}
                    <span>
                      {checking ? t.hero.checkingButton : t.hero.checkButton}
                    </span>
                  </button>
                </div>

                {validationError && (
                  <p
                    role="alert"
                    className="mt-3 text-xs font-medium text-red-300 flex items-center gap-1.5"
                  >
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{validationError}</span>
                  </p>
                )}

                <p className="mt-3 text-xs text-zinc-400 text-center sm:text-start">
                  {t.hero.privacyNote}
                </p>
              </form>
            </div>
          </section>
        )}

        {/* Active Content Container */}
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-12 space-y-12">
          {activeTab === 'checker' && (
            <>
              {/* Loading Scanner State */}
              {checking && (
                <section
                  aria-live="polite"
                  className="relative neon-panel rounded-2xl p-10 overflow-hidden text-center"
                >
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-purple-500/0 via-purple-500/20 to-purple-500/0 animate-cyber-scan"
                  />
                  <div className="relative flex flex-col items-center gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-purple-400/40 bg-purple-500/15 text-purple-300">
                      <Loader2 className="h-6 w-6 animate-spin" aria-hidden="true" />
                    </div>
                    <h2 className="font-display text-lg font-bold text-white">
                      {t.loading.title}
                    </h2>
                    <p className="text-sm text-zinc-400 max-w-md">
                      {t.loading.subtitle}
                    </p>
                  </div>
                </section>
              )}

              {/* Honest Error / Unavailable State */}
              {!checking && lookupError && (
                <section
                  role="alert"
                  className="neon-panel rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row items-start gap-5"
                >
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-amber-400/40 bg-amber-500/10 text-amber-300">
                    <AlertTriangle className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div className="flex-1 space-y-3">
                    <h2 className="font-display text-xl font-bold text-white">
                      {errorHeading}
                    </h2>
                    <p className="text-sm text-zinc-300 leading-relaxed max-w-2xl">
                      {lookupError.message}
                    </p>
                    <p className="text-xs text-zinc-400">
                      {t.error.genericHint}{' '}
                      <span className="text-purple-300">{t.error.honestyNote}</span>
                    </p>
                    {isAdmin && lookupError.diagnostics && lookupError.diagnostics.length > 0 ? (
                      <ul className="space-y-1 text-xs text-zinc-400 font-mono">
                        {lookupError.diagnostics.map((d) => (
                          <li key={d.providerId}>
                            <span className="text-zinc-200">{d.providerId}</span>:{' '}
                            <span>{d.message}</span>
                          </li>
                        ))}
                      </ul>
                    ) : isAdmin && lookupError.attemptedProviders.length > 0 ? (
                      <p className="text-xs text-zinc-500 font-mono">
                        {t.error.attemptedLabel}:{' '}
                        {lookupError.attemptedProviders.join(' · ')}
                      </p>
                    ) : null}
                    <div className="pt-1">
                      <button
                        type="button"
                        onClick={() => void runAccountLookup(uidInput, regionInput)}
                        className="inline-flex items-center gap-2 rounded-lg border border-purple-500/40 hover:border-purple-400 bg-purple-600/15 hover:bg-purple-600/25 px-4 py-2 text-xs font-semibold text-purple-100 transition-colors cursor-pointer"
                      >
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{t.error.retryButton}</span>
                      </button>
                    </div>
                  </div>
                </section>
              )}

              {/* Verified Account Result */}
              {!checking && result && (
                <AccountResultCard
                  account={result}
                  lang={lang}
                  t={t}
                  isSaved={isCurrentSaved}
                  isSaving={savingBookmark}
                  isRefreshing={refreshing}
                  isSignedIn={Boolean(user)}
                  isAdmin={isAdmin}
                  onSave={() => void handleToggleSave()}
                  onRefresh={() => void runAccountLookup(result.uid, regionInput, true)}
                  onSignInPrompt={() => void handleSignIn()}
                  onCheckAnother={handleClear}
                />
              )}

              {/* Compact How It Works & Disclaimer Section below */}
              <AboutSection t={t} />
            </>
          )}

          {activeTab === 'history' && (
            <HistoryView
              t={t}
              lang={lang}
              isSignedIn={Boolean(user)}
              loading={historyLoading}
              records={historyRecords}
              onSignIn={() => void handleSignIn()}
              onRefresh={() => void handleRefreshHistory()}
              onRecheck={handleRecheckFromList}
              onDelete={(id) => void handleDeleteCheck(id)}
              onGoChecker={() => setActiveTab('checker')}
            />
          )}

          {activeTab === 'saved' && (
            <SavedView
              t={t}
              lang={lang}
              isSignedIn={Boolean(user)}
              loading={savedLoading}
              records={savedRecords}
              onSignIn={() => void handleSignIn()}
              onRecheck={handleRecheckFromList}
              onSaveNote={handleSaveNote}
              onDelete={(uid) => void handleDeleteSaved(uid)}
            />
          )}

          {activeTab === 'about' && <AboutSection t={t} />}

          {activeTab === 'admin' && isAdmin && (
            <AdminDashboard
              lang={lang}
              t={t}
              loading={adminLoading}
              error={adminError}
              data={adminData}
              onRefresh={() => void fetchAdminOverview(user)}
              onSaveAdSense={handleSaveAdSense}
              onSaveSettings={handleSaveSettings}
              onSaveTheme={handleSaveTheme}
              onSaveTexts={handleSaveTexts}
              onSaveSocials={handleSaveSocials}
              onResetStats={handleResetStats}
            />
          )}
        </div>
      </main>

      <footer className="border-t border-white/10 bg-[#050408]/70 backdrop-blur-md">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-400">
          <div className="flex flex-col sm:flex-row items-center gap-1 sm:gap-3 text-center sm:text-start">
            <span className="font-display font-semibold text-zinc-200 tracking-wide">
              {t.brand}
            </span>
            <span aria-hidden="true" className="hidden sm:inline text-zinc-600">
              ·
            </span>
            <span>{t.footer.independent}</span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-4">
            {siteConfig?.socials?.enabled &&
              (siteConfig.socials.instagramUrl || siteConfig.socials.tiktokUrl) && (
                <div className="flex items-center gap-2.5">
                  {siteConfig.socials.instagramUrl && (
                    <a
                      href={siteConfig.socials.instagramUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Instagram"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-purple-500/30 bg-white/5 hover:border-purple-400 hover:bg-purple-600/20 px-2.5 py-1.5 text-xs font-medium text-zinc-200 hover:text-white transition-colors"
                    >
                      <svg
                        viewBox="0 0 24 24"
                        className="h-3.5 w-3.5 shrink-0"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                        <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                        <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
                      </svg>
                      <span>Instagram</span>
                    </a>
                  )}
                  {siteConfig.socials.tiktokUrl && (
                    <a
                      href={siteConfig.socials.tiktokUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="TikTok"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-purple-500/30 bg-white/5 hover:border-purple-400 hover:bg-purple-600/20 px-2.5 py-1.5 text-xs font-medium text-zinc-200 hover:text-white transition-colors"
                    >
                      <svg
                        viewBox="0 0 24 24"
                        className="h-3.5 w-3.5 shrink-0"
                        fill="currentColor"
                        aria-hidden="true"
                      >
                        <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1V9.01a6.27 6.27 0 0 0-.79-.05 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.33-6.34V8.69a8.18 8.18 0 0 0 4.78 1.52V6.76a4.85 4.85 0 0 1-1.01-.07Z" />
                      </svg>
                      <span>TikTok</span>
                    </a>
                  )}
                </div>
              )}
            <div>{t.footer.copyright}</div>
          </div>
        </div>
      </footer>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppContent />
    </ErrorBoundary>
  );
}
