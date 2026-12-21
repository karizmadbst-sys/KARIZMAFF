import {
  Activity,
  AlertTriangle,
  BarChart3,
  Check,
  Lock,
  Megaphone,
  Palette,
  RefreshCw,
  RotateCcw,
  Save,
  Server,
  Settings,
  Share2,
  ShieldCheck,
  Type,
  Users,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { formatRelativeDateTime } from '../lib/age';
import type { Lang, Translations } from '../lib/i18n';
import type {
  AdminAdSenseConfig,
  AdminOverviewResponse,
  AdminSiteSettings,
  AdminSocialLinksConfig,
  AdminTextOverrides,
  AdminThemeConfig,
} from '../types/account';

const DEFAULT_THEME: AdminThemeConfig = {
  accentColor: '#9333ea',
  accentGlowColor: '#a855f7',
  backgroundColor: '#06050a',
};

const EMPTY_TEXTS: AdminTextOverrides = {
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

const THEME_PRESETS: { labelEn: string; labelAr: string; theme: AdminThemeConfig }[] = [
  {
    labelEn: 'Cyber Purple (Default)',
    labelAr: 'بنفسجي سايبر (الافتراضي)',
    theme: { accentColor: '#9333ea', accentGlowColor: '#a855f7', backgroundColor: '#06050a' },
  },
  {
    labelEn: 'Electric Blue',
    labelAr: 'أزرق كهربائي',
    theme: { accentColor: '#2563eb', accentGlowColor: '#38bdf8', backgroundColor: '#050811' },
  },
  {
    labelEn: 'Emerald Neon',
    labelAr: 'أخضر زمردي',
    theme: { accentColor: '#059669', accentGlowColor: '#34d399', backgroundColor: '#040a08' },
  },
  {
    labelEn: 'Crimson Flame',
    labelAr: 'أحمر ناري',
    theme: { accentColor: '#dc2626', accentGlowColor: '#fb7185', backgroundColor: '#0b0506' },
  },
];

interface AdminDashboardProps {
  lang: Lang;
  t: Translations;
  loading: boolean;
  error: string | null;
  data: AdminOverviewResponse | null;
  onRefresh: () => void;
  onSaveAdSense: (config: AdminAdSenseConfig) => Promise<{ ok: boolean; message?: string }>;
  onSaveSettings: (settings: AdminSiteSettings) => Promise<{ ok: boolean; message?: string }>;
  onSaveTheme: (theme: AdminThemeConfig) => Promise<{ ok: boolean; message?: string }>;
  onSaveTexts: (texts: AdminTextOverrides) => Promise<{ ok: boolean; message?: string }>;
  onSaveSocials: (socials: AdminSocialLinksConfig) => Promise<{ ok: boolean; message?: string }>;
  onResetStats: () => Promise<void>;
}

export function AdminDashboard({
  lang,
  t,
  loading,
  error,
  data,
  onRefresh,
  onSaveAdSense,
  onSaveSettings,
  onSaveTheme,
  onSaveTexts,
  onSaveSocials,
  onResetStats,
}: AdminDashboardProps) {
  const isAr = lang === 'ar';
  const [adsenseDraft, setAdsenseDraft] = useState<AdminAdSenseConfig>({
    enabled: false,
    clientId: '',
    topSlotId: '',
    resultSlotId: '',
  });
  const [settingsDraft, setSettingsDraft] = useState<AdminSiteSettings>({
    maintenanceMode: false,
    announcementEn: '',
    announcementAr: '',
    rateLimitPerMinute: 30,
  });
  const [themeDraft, setThemeDraft] = useState<AdminThemeConfig>({ ...DEFAULT_THEME });
  const [textsDraft, setTextsDraft] = useState<AdminTextOverrides>({ ...EMPTY_TEXTS });
  const [socialsDraft, setSocialsDraft] = useState<AdminSocialLinksConfig>({
    enabled: true,
    instagramUrl: '',
    tiktokUrl: '',
  });
  const [adsSaving, setAdsSaving] = useState(false);
  const [adsMsg, setAdsMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [settingsSaving, setSettingsSaving] = useState(false);
  const [settingsMsg, setSettingsMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [themeSaving, setThemeSaving] = useState(false);
  const [themeMsg, setThemeMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [textsSaving, setTextsSaving] = useState(false);
  const [textsMsg, setTextsMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [socialsSaving, setSocialsSaving] = useState(false);
  const [socialsMsg, setSocialsMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [resetting, setResetting] = useState(false);

  useEffect(() => {
    if (data?.adsense) {
      setAdsenseDraft(data.adsense);
    }
    if (data?.settings) {
      setSettingsDraft(data.settings);
    }
    if (data?.theme) {
      setThemeDraft(data.theme);
    }
    if (data?.texts) {
      setTextsDraft(data.texts);
    }
    if (data?.socials) {
      setSocialsDraft(data.socials);
    }
  }, [data]);

  const providers = data?.providers ?? [];
  const stats = data?.stats;
  const successRate =
    stats && stats.totalLookups > 0
      ? Math.round((stats.successfulLookups / stats.totalLookups) * 100)
      : 0;

  const handleAdSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdsSaving(true);
    setAdsMsg(null);
    const res = await onSaveAdSense(adsenseDraft);
    setAdsSaving(false);
    setAdsMsg({
      ok: res.ok,
      text: res.ok
        ? isAr
          ? 'تم حفظ إعدادات AdSense بنجاح.'
          : 'AdSense configuration saved.'
        : res.message || (isAr ? 'فشل الحفظ.' : 'Save failed.'),
    });
  };

  const handleSettingsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSettingsSaving(true);
    setSettingsMsg(null);
    const res = await onSaveSettings(settingsDraft);
    setSettingsSaving(false);
    setSettingsMsg({
      ok: res.ok,
      text: res.ok
        ? isAr
          ? 'تم حفظ إعدادات الموقع بنجاح.'
          : 'Website settings saved.'
        : res.message || (isAr ? 'فشل الحفظ.' : 'Save failed.'),
    });
  };

  const handleThemeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setThemeSaving(true);
    setThemeMsg(null);
    const res = await onSaveTheme(themeDraft);
    setThemeSaving(false);
    setThemeMsg({
      ok: res.ok,
      text: res.ok
        ? isAr
          ? 'تم حفظ ألوان الموقع وتطبيقها بنجاح.'
          : 'Website colors saved and applied.'
        : res.message || (isAr ? 'فشل حفظ الألوان.' : 'Failed to save colors.'),
    });
  };

  const handleTextsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTextsSaving(true);
    setTextsMsg(null);
    const res = await onSaveTexts(textsDraft);
    setTextsSaving(false);
    setTextsMsg({
      ok: res.ok,
      text: res.ok
        ? isAr
          ? 'تم حفظ نصوص الموقع وتحديثها بنجاح.'
          : 'Website texts saved and updated.'
        : res.message || (isAr ? 'فشل حفظ النصوص.' : 'Failed to save texts.'),
    });
  };

  const handleSocialsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSocialsSaving(true);
    setSocialsMsg(null);
    const res = await onSaveSocials(socialsDraft);
    setSocialsSaving(false);
    setSocialsMsg({
      ok: res.ok,
      text: res.ok
        ? isAr
          ? 'تم حفظ روابط إنستغرام وتيك توك بنجاح.'
          : 'Instagram & TikTok links saved.'
        : res.message || (isAr ? 'فشل حفظ الروابط.' : 'Failed to save social links.'),
    });
  };

  const handleReset = async () => {
    setResetting(true);
    try {
      await onResetStats();
    } finally {
      setResetting(false);
    }
  };

  return (
    <section className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-purple-300 mb-1.5">
            <ShieldCheck className="h-4 w-4 text-purple-400" aria-hidden="true" />
            <span>{t.admin.badge}</span>
            {data?.adminEmail && (
              <span className="font-mono text-[11px] text-zinc-400">
                · {data.adminEmail}
              </span>
            )}
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
            {t.admin.title}
          </h2>
          <p className="text-sm text-zinc-400 mt-1 max-w-2xl">
            {t.admin.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void handleReset()}
            disabled={resetting || loading}
            className="inline-flex items-center gap-2 rounded-lg border border-white/15 hover:border-purple-400/50 bg-white/5 px-3.5 py-2 text-xs font-semibold text-zinc-200 whitespace-nowrap transition-colors cursor-pointer disabled:opacity-60"
          >
            <RotateCcw className={`h-3.5 w-3.5 ${resetting ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>{isAr ? 'تصفير الإحصائيات' : 'Reset Stats'}</span>
          </button>
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg border border-purple-500/40 hover:border-purple-400 bg-purple-600/15 hover:bg-purple-600/25 px-4 py-2 text-xs font-semibold text-purple-100 whitespace-nowrap transition-colors cursor-pointer disabled:opacity-60"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>{loading ? t.admin.refreshing : t.admin.refresh}</span>
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="neon-panel rounded-2xl p-5 flex items-start gap-3 text-sm text-amber-200"
        >
          <AlertTriangle className="h-5 w-5 shrink-0 text-amber-400 mt-0.5" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {/* 1. Website Statistics & Account Lookup Statistics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="neon-panel rounded-2xl p-5 space-y-1.5">
          <div className="flex items-center gap-2 text-xs text-zinc-400">
            <Users className="h-4 w-4 text-purple-400" aria-hidden="true" />
            <span>{isAr ? 'الزوار الفريدون' : 'Unique Visitors'}</span>
          </div>
          <p className="font-mono text-2xl sm:text-3xl font-bold text-white tabular-nums">
            {(stats?.uniqueVisitors ?? 0).toLocaleString('en-US')}
          </p>
        </div>

        <div className="neon-panel rounded-2xl p-5 space-y-1.5">
          <div className="flex items-center gap-2 text-xs text-zinc-400">
            <Activity className="h-4 w-4 text-purple-400" aria-hidden="true" />
            <span>{isAr ? 'إجمالي الطلبات' : 'Total Requests'}</span>
          </div>
          <p className="font-mono text-2xl sm:text-3xl font-bold text-white tabular-nums">
            {(stats?.totalRequests ?? 0).toLocaleString('en-US')}
          </p>
        </div>

        <div className="neon-panel rounded-2xl p-5 space-y-1.5">
          <div className="flex items-center gap-2 text-xs text-zinc-400">
            <BarChart3 className="h-4 w-4 text-purple-400" aria-hidden="true" />
            <span>{isAr ? 'إجمالي الفحوصات' : 'Account Lookups'}</span>
          </div>
          <p className="font-mono text-2xl sm:text-3xl font-bold text-white tabular-nums">
            {(stats?.totalLookups ?? 0).toLocaleString('en-US')}
          </p>
        </div>

        <div className="neon-panel rounded-2xl p-5 space-y-1.5">
          <div className="flex items-center gap-2 text-xs text-zinc-400">
            <Check className="h-4 w-4 text-emerald-400" aria-hidden="true" />
            <span>{isAr ? 'نسبة النجاح' : 'Success Rate'}</span>
          </div>
          <p className="font-mono text-2xl sm:text-3xl font-bold text-purple-300 tabular-nums">
            {successRate}%
          </p>
        </div>
      </div>

      {/* Breakdown Row: Lookup Outcomes + Top Regions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="neon-panel rounded-2xl p-6 space-y-4">
          <h3 className="font-display text-base font-bold text-white">
            {isAr ? 'تفاصيل عمليات الفحص' : 'Account Lookup Breakdown'}
          </h3>
          <div className="divide-y divide-white/10 text-sm">
            {[
              { label: isAr ? 'ناجحة' : 'Successful', val: stats?.successfulLookups ?? 0, color: 'text-emerald-400' },
              { label: isAr ? 'غير موجود' : 'Not Found', val: stats?.notFoundLookups ?? 0, color: 'text-amber-300' },
              { label: isAr ? 'تجاوز الحد' : 'Rate Limited', val: stats?.rateLimitedLookups ?? 0, color: 'text-purple-300' },
              { label: isAr ? 'أخطاء' : 'Unavailable / Errors', val: stats?.failedLookups ?? 0, color: 'text-red-300' },
            ].map((row) => (
              <div key={row.label} className="flex items-center justify-between py-2.5">
                <span className="text-zinc-300">{row.label}</span>
                <span className={`font-mono font-semibold tabular-nums ${row.color}`}>
                  {row.val.toLocaleString('en-US')}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="neon-panel rounded-2xl p-6 space-y-4">
          <h3 className="font-display text-base font-bold text-white">
            {isAr ? 'أكثر المناطق بحثاً' : 'Top Searched Regions'}
          </h3>
          {stats && stats.topRegions.length > 0 ? (
            <div className="divide-y divide-white/10 text-sm">
              {stats.topRegions.map((item) => (
                <div key={item.region} className="flex items-center justify-between py-2.5">
                  <span className="font-mono font-medium text-white">{item.region}</span>
                  <span className="font-mono text-purple-300 tabular-nums">
                    {item.count.toLocaleString('en-US')}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-zinc-500">
              {isAr ? 'لا توجد عمليات بحث مسجلة بعد.' : 'No account lookups recorded yet.'}
            </p>
          )}
        </div>
      </div>

      {/* 2. API Provider Management & Status */}
      <div className="neon-panel rounded-2xl p-6 sm:p-8 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Server className="h-5 w-5 text-purple-400 shrink-0" aria-hidden="true" />
            <h3 className="font-display text-lg font-bold text-white">
              {t.admin.providersTitle}
            </h3>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs text-zinc-400">
            <Lock className="h-3.5 w-3.5 text-purple-400" aria-hidden="true" />
            <span>{t.admin.adminOnlyNote}</span>
          </span>
        </div>

        <p className="text-sm text-zinc-400 max-w-2xl leading-relaxed">
          {t.admin.providersBody}
        </p>

        <div className="divide-y divide-white/10 border-t border-white/10">
          {providers.map((provider, idx) => {
            const metric = stats?.providerMetrics?.[provider.id];
            return (
              <div
                key={provider.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-3.5 text-sm"
              >
                <div className="min-w-0 flex flex-wrap items-center gap-x-2.5 gap-y-1">
                  <span className="font-mono text-xs text-zinc-500">#{idx + 1}</span>
                  <span className="font-medium text-white">{provider.label}</span>
                  <span className="font-mono text-xs text-zinc-400">
                    {provider.id}
                  </span>
                </div>
                <div className="flex items-center gap-4 shrink-0">
                  {metric && (
                    <span className="font-mono text-xs text-zinc-400 tabular-nums">
                      {metric.successes}/{metric.calls} ok
                    </span>
                  )}
                  <span
                    className={`text-xs font-semibold ${
                      provider.configured ? 'text-purple-300' : 'text-zinc-500'
                    }`}
                  >
                    {provider.id === 'custom-env'
                      ? provider.configured
                        ? t.admin.statusConfigured
                        : t.admin.statusNotSet
                      : provider.id === 'glob-info'
                        ? provider.configured
                          ? t.admin.statusActive
                          : t.admin.statusDisabled
                        : provider.configured
                          ? t.admin.statusActive
                          : t.admin.statusNotSet}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {data && (
          <div className="pt-4 border-t border-white/10 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-zinc-400">
            <span>
              {t.admin.customEnvLabel}:{' '}
              <strong className="text-zinc-200 font-medium">
                {data.customProviderConfigured
                  ? t.admin.statusConfigured
                  : t.admin.statusNotSet}
              </strong>
            </span>
            <span>
              {t.admin.globInfoLabel}:{' '}
              <strong className="text-zinc-200 font-medium">
                {data.globInfoEnabled ? t.admin.statusActive : t.admin.statusDisabled}
              </strong>
            </span>
          </div>
        )}
      </div>

      {/* 3. AdSense Advertising Configuration & Status */}
      <form onSubmit={(e) => void handleAdSubmit(e)} className="neon-panel rounded-2xl p-6 sm:p-8 space-y-5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Megaphone className="h-5 w-5 text-purple-400 shrink-0" aria-hidden="true" />
            <h3 className="font-display text-lg font-bold text-white">
              {isAr ? 'إعدادات وحالة إعلانات AdSense' : 'AdSense Configuration & Status'}
            </h3>
          </div>
          <span
            className={`text-xs font-semibold ${
              adsenseDraft.enabled && adsenseDraft.clientId
                ? 'text-emerald-400'
                : 'text-zinc-500'
            }`}
          >
            {adsenseDraft.enabled && adsenseDraft.clientId
              ? isAr
                ? 'مُفعّل'
                : 'Active'
              : isAr
                ? 'متوقف'
                : 'Disabled'}
          </span>
        </div>

        <label className="inline-flex items-center gap-2.5 text-sm text-zinc-200 cursor-pointer">
          <input
            type="checkbox"
            checked={adsenseDraft.enabled}
            onChange={(e) =>
              setAdsenseDraft((prev) => ({ ...prev, enabled: e.target.checked }))
            }
            className="h-4 w-4 accent-purple-600"
          />
          <span>{isAr ? 'تفعيل إعلانات AdSense على الموقع' : 'Enable AdSense ads on the website'}</span>
        </label>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-zinc-400">
              {isAr ? 'معرّف الناشر (Client ID)' : 'Publisher Client ID'}
            </label>
            <input
              type="text"
              value={adsenseDraft.clientId}
              onChange={(e) =>
                setAdsenseDraft((prev) => ({ ...prev, clientId: e.target.value }))
              }
              placeholder="ca-pub-0000000000000000"
              className="w-full h-10 rounded-lg border border-purple-500/30 bg-[#09070f] px-3 font-mono text-xs text-white focus:border-purple-400 focus:outline-none"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-zinc-400">
              {isAr ? 'وحدة الإعلان العلوية (Slot)' : 'Top Ad Slot ID'}
            </label>
            <input
              type="text"
              value={adsenseDraft.topSlotId}
              onChange={(e) =>
                setAdsenseDraft((prev) => ({ ...prev, topSlotId: e.target.value }))
              }
              placeholder="1234567890"
              className="w-full h-10 rounded-lg border border-purple-500/30 bg-[#09070f] px-3 font-mono text-xs text-white focus:border-purple-400 focus:outline-none"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-zinc-400">
              {isAr ? 'وحدة إعلان النتائج (Slot)' : 'Results Ad Slot ID'}
            </label>
            <input
              type="text"
              value={adsenseDraft.resultSlotId}
              onChange={(e) =>
                setAdsenseDraft((prev) => ({ ...prev, resultSlotId: e.target.value }))
              }
              placeholder="1234567890"
              className="w-full h-10 rounded-lg border border-purple-500/30 bg-[#09070f] px-3 font-mono text-xs text-white focus:border-purple-400 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs">
            {adsMsg && (
              <span className={adsMsg.ok ? 'text-emerald-400' : 'text-red-300'}>
                {adsMsg.text}
              </span>
            )}
          </div>
          <button
            type="submit"
            disabled={adsSaving}
            className="inline-flex items-center gap-2 rounded-lg bg-purple-600 hover:bg-purple-500 px-4 py-2 text-xs font-semibold text-white cursor-pointer disabled:opacity-60"
          >
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{adsSaving ? (isAr ? 'جاري الحفظ...' : 'Saving...') : isAr ? 'حفظ AdSense' : 'Save AdSense'}</span>
          </button>
        </div>
      </form>

      {/* 4. Website Settings & Management */}
      <form onSubmit={(e) => void handleSettingsSubmit(e)} className="neon-panel rounded-2xl p-6 sm:p-8 space-y-5">
        <div className="flex items-center gap-2.5">
          <Settings className="h-5 w-5 text-purple-400 shrink-0" aria-hidden="true" />
          <h3 className="font-display text-lg font-bold text-white">
            {isAr ? 'إعدادات وإدارة الموقع' : 'Website Settings & Management'}
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-6">
          <label className="inline-flex items-center gap-2.5 text-sm text-zinc-200 cursor-pointer">
            <input
              type="checkbox"
              checked={settingsDraft.maintenanceMode}
              onChange={(e) =>
                setSettingsDraft((prev) => ({ ...prev, maintenanceMode: e.target.checked }))
              }
              className="h-4 w-4 accent-purple-600"
            />
            <span>{isAr ? 'وضع الصيانة (إيقاف الفحص للزوار فقط)' : 'Maintenance mode (pause lookups for visitors)'}</span>
          </label>

          <div className="flex items-center gap-2 text-xs text-zinc-300">
            <label htmlFor="admin-rate-limit">
              {isAr ? 'الحد الأقصى للطلبات/دقيقة:' : 'Rate limit (req/min):'}
            </label>
            <input
              id="admin-rate-limit"
              type="number"
              min={5}
              max={120}
              value={settingsDraft.rateLimitPerMinute}
              onChange={(e) =>
                setSettingsDraft((prev) => ({
                  ...prev,
                  rateLimitPerMinute: Number(e.target.value) || 30,
                }))
              }
              className="w-20 h-9 rounded-lg border border-purple-500/30 bg-[#09070f] px-2.5 font-mono text-xs text-white focus:border-purple-400 focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-zinc-400">
              {isAr ? 'شريط تنبيه عام (English)' : 'Public announcement (English)'}
            </label>
            <input
              type="text"
              maxLength={240}
              value={settingsDraft.announcementEn}
              onChange={(e) =>
                setSettingsDraft((prev) => ({ ...prev, announcementEn: e.target.value }))
              }
              placeholder={isAr ? 'اختياري...' : 'Optional banner message...'}
              className="w-full h-10 rounded-lg border border-purple-500/30 bg-[#09070f] px-3 text-xs text-white focus:border-purple-400 focus:outline-none"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-zinc-400">
              {isAr ? 'شريط تنبيه عام (العربية)' : 'Public announcement (Arabic)'}
            </label>
            <input
              type="text"
              maxLength={240}
              value={settingsDraft.announcementAr}
              onChange={(e) =>
                setSettingsDraft((prev) => ({ ...prev, announcementAr: e.target.value }))
              }
              placeholder={isAr ? 'رسالة اختيارية للزوار...' : 'Optional Arabic banner...'}
              className="w-full h-10 rounded-lg border border-purple-500/30 bg-[#09070f] px-3 text-xs text-white focus:border-purple-400 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs">
            {settingsMsg && (
              <span className={settingsMsg.ok ? 'text-emerald-400' : 'text-red-300'}>
                {settingsMsg.text}
              </span>
            )}
          </div>
          <button
            type="submit"
            disabled={settingsSaving}
            className="inline-flex items-center gap-2 rounded-lg bg-purple-600 hover:bg-purple-500 px-4 py-2 text-xs font-semibold text-white cursor-pointer disabled:opacity-60"
          >
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{settingsSaving ? (isAr ? 'جاري الحفظ...' : 'Saving...') : isAr ? 'حفظ الإعدادات' : 'Save Settings'}</span>
          </button>
        </div>
      </form>

      {/* 5. Website Colors Customization */}
      <form onSubmit={(e) => void handleThemeSubmit(e)} className="neon-panel rounded-2xl p-6 sm:p-8 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Palette className="h-5 w-5 text-purple-400 shrink-0" aria-hidden="true" />
            <h3 className="font-display text-lg font-bold text-white">
              {isAr ? 'تغيير ألوان الموقع' : 'Website Colors'}
            </h3>
          </div>
          <button
            type="button"
            onClick={() => setThemeDraft({ ...DEFAULT_THEME })}
            className="text-xs font-medium text-zinc-400 hover:text-white transition-colors cursor-pointer self-start sm:self-auto"
          >
            {isAr ? 'استعادة الألوان الافتراضية' : 'Reset Default Colors'}
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          {THEME_PRESETS.map((preset) => (
            <button
              key={preset.labelEn}
              type="button"
              onClick={() => setThemeDraft({ ...preset.theme })}
              className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/5 hover:border-purple-400/60 px-3 py-1.5 text-xs text-zinc-200 transition-colors cursor-pointer"
            >
              <span
                className="h-3.5 w-3.5 rounded-full border border-white/25 shrink-0"
                style={{ backgroundColor: preset.theme.accentColor }}
                aria-hidden="true"
              />
              <span>{isAr ? preset.labelAr : preset.labelEn}</span>
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            {
              key: 'accentColor' as const,
              label: isAr ? 'اللون الرئيسي (الأزرار)' : 'Primary Accent Color',
            },
            {
              key: 'accentGlowColor' as const,
              label: isAr ? 'لون التوهج والحدود' : 'Glow & Highlight Color',
            },
            {
              key: 'backgroundColor' as const,
              label: isAr ? 'لون الخلفية (الوضع الليلي)' : 'Dark Background Base',
            },
          ].map((field) => (
            <div key={field.key} className="space-y-1.5">
              <label className="block text-xs font-medium text-zinc-400">
                {field.label}
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  aria-label={field.label}
                  value={/^#[0-9a-fA-F]{6}$/.test(themeDraft[field.key]) ? themeDraft[field.key] : DEFAULT_THEME[field.key]}
                  onChange={(e) =>
                    setThemeDraft((prev) => ({ ...prev, [field.key]: e.target.value }))
                  }
                  className="h-10 w-12 rounded-lg border border-purple-500/30 bg-[#09070f] p-1 cursor-pointer shrink-0"
                />
                <input
                  type="text"
                  maxLength={7}
                  value={themeDraft[field.key]}
                  onChange={(e) =>
                    setThemeDraft((prev) => ({ ...prev, [field.key]: e.target.value }))
                  }
                  placeholder={DEFAULT_THEME[field.key]}
                  className="w-full h-10 rounded-lg border border-purple-500/30 bg-[#09070f] px-3 font-mono text-xs text-white focus:border-purple-400 focus:outline-none"
                />
              </div>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs">
            {themeMsg && (
              <span className={themeMsg.ok ? 'text-emerald-400' : 'text-red-300'}>
                {themeMsg.text}
              </span>
            )}
          </div>
          <button
            type="submit"
            disabled={themeSaving}
            className="inline-flex items-center gap-2 rounded-lg bg-purple-600 hover:bg-purple-500 px-4 py-2 text-xs font-semibold text-white cursor-pointer disabled:opacity-60"
          >
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{themeSaving ? (isAr ? 'جاري الحفظ...' : 'Saving...') : isAr ? 'حفظ الألوان' : 'Save Colors'}</span>
          </button>
        </div>
      </form>

      {/* 6. Website Text / Copy Editor */}
      <form onSubmit={(e) => void handleTextsSubmit(e)} className="neon-panel rounded-2xl p-6 sm:p-8 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Type className="h-5 w-5 text-purple-400 shrink-0" aria-hidden="true" />
            <h3 className="font-display text-lg font-bold text-white">
              {isAr ? 'تعديل كتابة الموقع' : 'Website Text Editor'}
            </h3>
          </div>
          <button
            type="button"
            onClick={() => setTextsDraft({ ...EMPTY_TEXTS })}
            className="text-xs font-medium text-zinc-400 hover:text-white transition-colors cursor-pointer self-start sm:self-auto"
          >
            {isAr ? 'استعادة النصوص الافتراضية' : 'Reset Default Texts'}
          </button>
        </div>

        <p className="text-xs text-zinc-400">
          {isAr
            ? 'اترك أي خانة فارغة للاحتفاظ بالنص الافتراضي للموقع. يتم تحديث النصوص مباشرة عند الحفظ.'
            : 'Leave any field empty to keep the default built-in website text. Updates apply live when saved.'}
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5 md:col-span-2">
            <label className="block text-xs font-medium text-zinc-400">
              {isAr ? 'اسم الموقع (Brand Name)' : 'Website Brand Name'}
            </label>
            <input
              type="text"
              maxLength={40}
              value={textsDraft.brand}
              onChange={(e) => setTextsDraft((prev) => ({ ...prev, brand: e.target.value }))}
              placeholder="KARIZMA FF CHECKER"
              className="w-full h-10 rounded-lg border border-purple-500/30 bg-[#09070f] px-3 text-xs text-white focus:border-purple-400 focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-zinc-400">
              {isAr ? 'العنوان الصغير (English)' : 'Hero Eyebrow (English)'}
            </label>
            <input
              type="text"
              maxLength={60}
              value={textsDraft.heroEyebrowEn}
              onChange={(e) => setTextsDraft((prev) => ({ ...prev, heroEyebrowEn: e.target.value }))}
              placeholder={t.hero.eyebrow}
              className="w-full h-10 rounded-lg border border-purple-500/30 bg-[#09070f] px-3 text-xs text-white focus:border-purple-400 focus:outline-none"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-zinc-400">
              {isAr ? 'العنوان الصغير (العربية)' : 'Hero Eyebrow (Arabic)'}
            </label>
            <input
              type="text"
              maxLength={60}
              value={textsDraft.heroEyebrowAr}
              onChange={(e) => setTextsDraft((prev) => ({ ...prev, heroEyebrowAr: e.target.value }))}
              placeholder="أداة فحص حسابات فري فاير"
              className="w-full h-10 rounded-lg border border-purple-500/30 bg-[#09070f] px-3 text-xs text-white focus:border-purple-400 focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-zinc-400">
              {isAr ? 'العنوان الرئيسي (English)' : 'Hero Title (English)'}
            </label>
            <input
              type="text"
              maxLength={120}
              value={textsDraft.heroTitleEn}
              onChange={(e) => setTextsDraft((prev) => ({ ...prev, heroTitleEn: e.target.value }))}
              placeholder="Optional custom English title..."
              className="w-full h-10 rounded-lg border border-purple-500/30 bg-[#09070f] px-3 text-xs text-white focus:border-purple-400 focus:outline-none"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-zinc-400">
              {isAr ? 'العنوان الرئيسي (العربية)' : 'Hero Title (Arabic)'}
            </label>
            <input
              type="text"
              maxLength={120}
              value={textsDraft.heroTitleAr}
              onChange={(e) => setTextsDraft((prev) => ({ ...prev, heroTitleAr: e.target.value }))}
              placeholder="عنوان عربي مخصص (اختياري)..."
              className="w-full h-10 rounded-lg border border-purple-500/30 bg-[#09070f] px-3 text-xs text-white focus:border-purple-400 focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-zinc-400">
              {isAr ? 'الوصف تحت العنوان (English)' : 'Hero Subtitle (English)'}
            </label>
            <input
              type="text"
              maxLength={240}
              value={textsDraft.heroSubtitleEn}
              onChange={(e) => setTextsDraft((prev) => ({ ...prev, heroSubtitleEn: e.target.value }))}
              placeholder="Optional custom English subtitle..."
              className="w-full h-10 rounded-lg border border-purple-500/30 bg-[#09070f] px-3 text-xs text-white focus:border-purple-400 focus:outline-none"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-zinc-400">
              {isAr ? 'الوصف تحت العنوان (العربية)' : 'Hero Subtitle (Arabic)'}
            </label>
            <input
              type="text"
              maxLength={240}
              value={textsDraft.heroSubtitleAr}
              onChange={(e) => setTextsDraft((prev) => ({ ...prev, heroSubtitleAr: e.target.value }))}
              placeholder="وصف عربي مخصص (اختياري)..."
              className="w-full h-10 rounded-lg border border-purple-500/30 bg-[#09070f] px-3 text-xs text-white focus:border-purple-400 focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-zinc-400">
              {isAr ? 'نص زر الفحص (English)' : 'Check Button Text (English)'}
            </label>
            <input
              type="text"
              maxLength={40}
              value={textsDraft.checkButtonEn}
              onChange={(e) => setTextsDraft((prev) => ({ ...prev, checkButtonEn: e.target.value }))}
              placeholder="Check Account"
              className="w-full h-10 rounded-lg border border-purple-500/30 bg-[#09070f] px-3 text-xs text-white focus:border-purple-400 focus:outline-none"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-zinc-400">
              {isAr ? 'نص زر الفحص (العربية)' : 'Check Button Text (Arabic)'}
            </label>
            <input
              type="text"
              maxLength={40}
              value={textsDraft.checkButtonAr}
              onChange={(e) => setTextsDraft((prev) => ({ ...prev, checkButtonAr: e.target.value }))}
              placeholder="فحص الحساب"
              className="w-full h-10 rounded-lg border border-purple-500/30 bg-[#09070f] px-3 text-xs text-white focus:border-purple-400 focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-zinc-400">
              {isAr ? 'نص الحقوق في الأسفل (English)' : 'Footer Copyright Text (English)'}
            </label>
            <input
              type="text"
              maxLength={180}
              value={textsDraft.footerTextEn}
              onChange={(e) => setTextsDraft((prev) => ({ ...prev, footerTextEn: e.target.value }))}
              placeholder="Optional footer text..."
              className="w-full h-10 rounded-lg border border-purple-500/30 bg-[#09070f] px-3 text-xs text-white focus:border-purple-400 focus:outline-none"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-zinc-400">
              {isAr ? 'نص الحقوق في الأسفل (العربية)' : 'Footer Copyright Text (Arabic)'}
            </label>
            <input
              type="text"
              maxLength={180}
              value={textsDraft.footerTextAr}
              onChange={(e) => setTextsDraft((prev) => ({ ...prev, footerTextAr: e.target.value }))}
              placeholder="نص الحقوق في أسفل الموقع (اختياري)..."
              className="w-full h-10 rounded-lg border border-purple-500/30 bg-[#09070f] px-3 text-xs text-white focus:border-purple-400 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs">
            {textsMsg && (
              <span className={textsMsg.ok ? 'text-emerald-400' : 'text-red-300'}>
                {textsMsg.text}
              </span>
            )}
          </div>
          <button
            type="submit"
            disabled={textsSaving}
            className="inline-flex items-center gap-2 rounded-lg bg-purple-600 hover:bg-purple-500 px-4 py-2 text-xs font-semibold text-white cursor-pointer disabled:opacity-60"
          >
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{textsSaving ? (isAr ? 'جاري الحفظ...' : 'Saving...') : isAr ? 'حفظ النصوص' : 'Save Texts'}</span>
          </button>
        </div>
      </form>

      {/* 7. Instagram & TikTok Social Links */}
      <form onSubmit={(e) => void handleSocialsSubmit(e)} className="neon-panel rounded-2xl p-6 sm:p-8 space-y-5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Share2 className="h-5 w-5 text-purple-400 shrink-0" aria-hidden="true" />
            <h3 className="font-display text-lg font-bold text-white">
              {isAr ? 'روابط إنستغرام وتيك توك' : 'Instagram & TikTok Links'}
            </h3>
          </div>
          <span
            className={`text-xs font-semibold ${
              socialsDraft.enabled && (socialsDraft.instagramUrl || socialsDraft.tiktokUrl)
                ? 'text-emerald-400'
                : 'text-zinc-500'
            }`}
          >
            {socialsDraft.enabled && (socialsDraft.instagramUrl || socialsDraft.tiktokUrl)
              ? isAr
                ? 'ظاهر للزوار'
                : 'Visible'
              : isAr
                ? 'مخفي'
                : 'Hidden'}
          </span>
        </div>

        <label className="inline-flex items-center gap-2.5 text-sm text-zinc-200 cursor-pointer">
          <input
            type="checkbox"
            checked={socialsDraft.enabled}
            onChange={(e) =>
              setSocialsDraft((prev) => ({ ...prev, enabled: e.target.checked }))
            }
            className="h-4 w-4 accent-purple-600"
          />
          <span>
            {isAr
              ? 'إظهار روابط إنستغرام وتيك توك في الموقع'
              : 'Show Instagram & TikTok links on the website'}
          </span>
        </label>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="admin-instagram-url" className="block text-xs font-medium text-zinc-400">
              {isAr ? 'رابط حساب إنستغرام (Instagram)' : 'Instagram Account URL'}
            </label>
            <input
              id="admin-instagram-url"
              type="text"
              value={socialsDraft.instagramUrl}
              onChange={(e) =>
                setSocialsDraft((prev) => ({ ...prev, instagramUrl: e.target.value }))
              }
              placeholder="https://instagram.com/your_account"
              className="w-full h-10 rounded-lg border border-purple-500/30 bg-[#09070f] px-3 font-mono text-xs text-white focus:border-purple-400 focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="admin-tiktok-url" className="block text-xs font-medium text-zinc-400">
              {isAr ? 'رابط حساب تيك توك (TikTok)' : 'TikTok Account URL'}
            </label>
            <input
              id="admin-tiktok-url"
              type="text"
              value={socialsDraft.tiktokUrl}
              onChange={(e) =>
                setSocialsDraft((prev) => ({ ...prev, tiktokUrl: e.target.value }))
              }
              placeholder="https://tiktok.com/@your_account"
              className="w-full h-10 rounded-lg border border-purple-500/30 bg-[#09070f] px-3 font-mono text-xs text-white focus:border-purple-400 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs">
            {socialsMsg && (
              <span className={socialsMsg.ok ? 'text-emerald-400' : 'text-red-300'}>
                {socialsMsg.text}
              </span>
            )}
          </div>
          <button
            type="submit"
            disabled={socialsSaving}
            className="inline-flex items-center gap-2 rounded-lg bg-purple-600 hover:bg-purple-500 px-4 py-2 text-xs font-semibold text-white cursor-pointer disabled:opacity-60"
          >
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{socialsSaving ? (isAr ? 'جاري الحفظ...' : 'Saving...') : isAr ? 'حفظ الروابط' : 'Save Links'}</span>
          </button>
        </div>
      </form>

      {/* 8. Recent Visitor & Lookup Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="neon-panel rounded-2xl p-6 space-y-4">
          <h3 className="font-display text-base font-bold text-white">
            {isAr ? 'آخر عمليات الفحص' : 'Recent Account Lookups'}
          </h3>
          {stats && stats.recentLookups.length > 0 ? (
            <div className="divide-y divide-white/10 text-xs max-h-64 overflow-y-auto">
              {stats.recentLookups.map((item, i) => (
                <div key={`${item.atIso}-${i}`} className="flex items-center justify-between gap-2 py-2.5">
                  <div className="flex items-center gap-2 font-mono">
                    <span className="text-zinc-200">{item.uidMasked}</span>
                    <span className="text-zinc-500">{item.region}</span>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span
                      className={`font-semibold ${
                        item.status === 'ok'
                          ? 'text-emerald-400'
                          : item.status === 'not_found'
                            ? 'text-amber-300'
                            : 'text-red-300'
                      }`}
                    >
                      {item.status}
                    </span>
                    <span className="text-zinc-500 tabular-nums">
                      {formatRelativeDateTime(Date.parse(item.atIso), lang)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-zinc-500">
              {isAr ? 'لا يوجد نشاط بعد.' : 'No recent lookup activity yet.'}
            </p>
          )}
        </div>

        <div className="neon-panel rounded-2xl p-6 space-y-4">
          <h3 className="font-display text-base font-bold text-white">
            {isAr ? 'نشاط الزوار الأخير' : 'Recent Visitor Activity'}
          </h3>
          {stats && stats.recentVisitors.length > 0 ? (
            <div className="divide-y divide-white/10 text-xs max-h-64 overflow-y-auto">
              {stats.recentVisitors.map((item, i) => (
                <div key={`${item.atIso}-${i}`} className="flex items-center justify-between gap-2 py-2.5 font-mono">
                  <div className="flex items-center gap-2">
                    <span className="text-purple-300">#{item.visitorHash.slice(0, 6)}</span>
                    <span className="text-zinc-300">{item.path}</span>
                  </div>
                  <span className="text-zinc-500 tabular-nums">
                    {formatRelativeDateTime(Date.parse(item.atIso), lang)}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-zinc-500">
              {isAr ? 'لا يوجد زوار مسجلين بعد.' : 'No recent visitor activity yet.'}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
