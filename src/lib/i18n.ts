export type Lang = 'en' | 'ar';

export interface Translations {
  brand: string;
  nav: {
    checker: string;
    history: string;
    saved: string;
    about: string;
    admin: string;
    signIn: string;
    signOut: string;
    switchLang: string;
  };
  hero: {
    eyebrow: string;
    title: string;
    subtitle: string;
    uidLabel: string;
    uidPlaceholder: string;
    regionLabel: string;
    autoRegion: string;
    checkButton: string;
    checkingButton: string;
    clearButton: string;
    invalidUid: string;
    privacyNote: string;
  };
  loading: {
    title: string;
    subtitle: string;
  };
  result: {
    verifiedLabel: string;
    partialLabel: string;
    nickname: string;
    uid: string;
    level: string;
    region: string;
    creationDate: string;
    accountAge: string;
    totalDays: string;
    years: string;
    months: string;
    days: string;
    extraTitle: string;
    lastLogin: string;
    likes: string;
    badges: string;
    guild: string;
    version: string;
    signature: string;
    primeLevel: string;
    shortAgeLabel: string;
    copyBio: string;
    bioUnavailable: string;
    refreshData: string;
    refreshingData: string;
    themePurple: string;
    themeGold: string;
    unavailableDate: string;
    unavailableDateHelp: string;
    sourceLabel: string;
    verifiedSource: string;
    copyUid: string;
    copyNickname: string;
    copyCreationDate: string;
    copied: string;
    copySummary: string;
    shareLink: string;
    linkCopied: string;
    saveAccount: string;
    savedAccount: string;
    checkAnother: string;
    signInToSave: string;
    notProvided: string;
  };
  error: {
    titleNotFound: string;
    titleUnavailable: string;
    titleRateLimited: string;
    genericHint: string;
    attemptedLabel: string;
    retryButton: string;
    honestyNote: string;
  };
  history: {
    title: string;
    subtitle: string;
    signInTitle: string;
    signInBody: string;
    emptyTitle: string;
    emptyBody: string;
    emptyAction: string;
    colPlayer: string;
    colUid: string;
    colRegion: string;
    colLevel: string;
    colAge: string;
    colChecked: string;
    colActions: string;
    recheck: string;
    remove: string;
    refresh: string;
    unavailable: string;
  };
  saved: {
    title: string;
    subtitle: string;
    signInTitle: string;
    signInBody: string;
    emptyTitle: string;
    emptyBody: string;
    notePlaceholder: string;
    saveNote: string;
    noteSaved: string;
    remove: string;
    recheck: string;
    createdOn: string;
    totalDaysLabel: string;
  };
  about: {
    title: string;
    subtitle: string;
    steps: { title: string; body: string }[];
    disclaimer: string;
  };
  admin: {
    badge: string;
    title: string;
    subtitle: string;
    refresh: string;
    refreshing: string;
    providersTitle: string;
    providersBody: string;
    adminOnlyNote: string;
    statusActive: string;
    statusConfigured: string;
    statusNotSet: string;
    statusDisabled: string;
    customEnvLabel: string;
    globInfoLabel: string;
    loadError: string;
  };
  footer: {
    tagline: string;
    independent: string;
    copyright: string;
  };
}

export const TRANSLATIONS: Record<Lang, Translations> = {
  en: {
    brand: 'KARIZMA FF',
    nav: {
      checker: 'Checker',
      history: 'History',
      saved: 'Saved',
      about: 'How It Works',
      admin: 'Admin Control Panel',
      signIn: 'Sign In',
      signOut: 'Sign Out',
      switchLang: 'العربية',
    },
    hero: {
      eyebrow: 'KARIZMA FF CHECKER',
      title: 'FREE FIRE ACCOUNT CHECKER',
      subtitle: 'Discover the age of your Free Fire account.',
      uidLabel: 'Free Fire UID',
      uidPlaceholder: 'Enter player UID (e.g. 1633864660)',
      regionLabel: 'Server Region',
      autoRegion: 'Auto Detect',
      checkButton: 'Check Account',
      checkingButton: 'Checking...',
      clearButton: 'Clear',
      invalidUid: 'Please enter a valid numeric UID between 5 and 15 digits.',
      privacyNote: 'Verified data only. Creation dates are never guessed from level.',
    },
    loading: {
      title: 'Querying live account records',
      subtitle: 'Verifying live Free Fire account data for this UID.',
    },
    result: {
      verifiedLabel: 'Verified Creation Date',
      partialLabel: 'Creation Date Unavailable',
      nickname: 'Player Nickname',
      uid: 'Player UID',
      level: 'Account Level',
      region: 'Region',
      creationDate: 'Account Creation Date',
      accountAge: 'Account Age',
      totalDays: 'Total Days Since Creation',
      years: 'Years',
      months: 'Months',
      days: 'Days',
      extraTitle: 'Additional Account Details',
      lastLogin: 'Last Login',
      likes: 'Likes',
      badges: 'Badges',
      guild: 'Guild',
      version: 'Release Version',
      signature: 'Bio',
      primeLevel: 'Prime Level',
      shortAgeLabel: 'Age',
      copyBio: 'Copy Bio',
      bioUnavailable: 'No bio returned by the provider.',
      refreshData: 'Refresh Data',
      refreshingData: 'Refreshing...',
      themePurple: 'Purple',
      themeGold: 'Gold',
      unavailableDate: 'Not returned by provider',
      unavailableDateHelp:
        'The upstream provider returned profile details without a verified creation timestamp. We never estimate dates from account level.',
      sourceLabel: 'Data status',
      verifiedSource: 'Verified Live Data',
      copyUid: 'Copy UID',
      copyNickname: 'Copy Nickname',
      copyCreationDate: 'Copy Creation Date',
      copied: 'Copied',
      copySummary: 'Copy Summary',
      shareLink: 'Share Link',
      linkCopied: 'Link Copied',
      saveAccount: 'Save Account',
      savedAccount: 'Saved',
      checkAnother: 'Check Another',
      signInToSave: 'Sign in with Google to save accounts and history.',
      notProvided: 'Unavailable',
    },
    error: {
      titleNotFound: 'Account Not Found',
      titleUnavailable: 'Live Data Unavailable',
      titleRateLimited: 'Too Many Requests',
      genericHint:
        'Try selecting the exact server region for this UID, or retry in a moment.',
      attemptedLabel: 'Checked sources',
      retryButton: 'Try Again',
      honestyNote:
        'KARIZMA FF CHECKER never displays fabricated stats or estimated creation dates.',
    },
    history: {
      title: 'Lookup History',
      subtitle: 'Your recent Free Fire account checks synced to your Google account.',
      signInTitle: 'Sign in to keep your lookup history',
      signInBody:
        'Connect with Google to automatically record every verified check and reload accounts anytime.',
      emptyTitle: 'No checks recorded yet',
      emptyBody: 'Run your first Free Fire UID lookup and it will appear here automatically.',
      emptyAction: 'Go to Checker',
      colPlayer: 'Player',
      colUid: 'UID',
      colRegion: 'Region',
      colLevel: 'Level',
      colAge: 'Account Age',
      colChecked: 'Checked',
      colActions: 'Actions',
      recheck: 'Check',
      remove: 'Remove',
      refresh: 'Refresh',
      unavailable: 'Unavailable',
    },
    saved: {
      title: 'Saved Accounts',
      subtitle: 'Pinned Free Fire accounts with live age tracking and personal notes.',
      signInTitle: 'Sign in to save favorite accounts',
      signInBody:
        'Bookmark your main account, squadmates, or veteran UIDs with private notes synced across devices.',
      emptyTitle: 'No saved accounts yet',
      emptyBody: 'Check any UID and click Save Account to pin it here for quick tracking.',
      notePlaceholder: 'Add a private note (max 200 chars)...',
      saveNote: 'Save Note',
      noteSaved: 'Saved',
      remove: 'Remove',
      recheck: 'Refresh Live',
      createdOn: 'Created',
      totalDaysLabel: 'total days',
    },
    about: {
      title: 'How Account Age Is Verified',
      subtitle: 'Built around strict data integrity and verified account timestamps.',
      steps: [
        {
          title: '01. Live UID Verification',
          body: 'Your UID is checked securely on the server to retrieve genuine, up-to-date Free Fire profile details matching that exact player ID.',
        },
        {
          title: '02. Timestamp Verification',
          body: 'We accept only real Unix creation timestamps (dated August 2017 or later) and reject invalid or missing values.',
        },
        {
          title: '03. Exact Calendar Calculation',
          body: 'Account age in years, months, days, and total elapsed days is computed accurately in UTC—including leap years and variable month lengths.',
        },
      ],
      disclaimer:
        'This website is an independent tool and is not affiliated with Garena Free Fire or any external game store.',
    },
    admin: {
      badge: 'Protected Admin Control Panel',
      title: 'Admin Control Panel',
      subtitle: 'Private management center accessible exclusively to the authorized administrator.',
      refresh: 'Refresh Data',
      refreshing: 'Refreshing...',
      providersTitle: 'API Provider Management & Status',
      providersBody:
        'Live server-side provider order, configuration state, and real lookup metrics. Secret keys and URLs stay strictly on the server.',
      adminOnlyNote: 'Server-verified admin access',
      statusActive: 'Active Gateway',
      statusConfigured: 'Configured',
      statusNotSet: 'Optional (Env not set)',
      statusDisabled: 'Disabled',
      customEnvLabel: 'Private Env Provider',
      globInfoLabel: 'Glob-Info Fallback',
      loadError: 'Unable to load administrator dashboard data.',
    },
    footer: {
      tagline: 'KARIZMA FF CHECKER — Independent Free Fire account age checker.',
      independent: 'Not affiliated with Garena Free Fire or any store.',
      copyright: '© 2026 KARIZMA FF CHECKER',
    },
  },
  ar: {
    brand: 'KARIZMA FF',
    nav: {
      checker: 'الفاحص',
      history: 'السجل',
      saved: 'المحفوظات',
      about: 'كيف يعمل',
      admin: 'لوحة التحكم',
      signIn: 'تسجيل الدخول',
      signOut: 'خروج',
      switchLang: 'English',
    },
    hero: {
      eyebrow: 'KARIZMA FF CHECKER',
      title: 'فاحص حسابات فري فاير',
      subtitle: 'اكتشف العمر الحقيقي لحسابك في فري فاير بدقة.',
      uidLabel: 'معرّف اللاعب (UID)',
      uidPlaceholder: 'أدخل UID اللاعب (مثال: 1633864660)',
      regionLabel: 'منطقة السيرفر',
      autoRegion: 'كشف تلقائي',
      checkButton: 'فحص الحساب',
      checkingButton: 'جاري الفحص...',
      clearButton: 'مسح',
      invalidUid: 'يرجى إدخال رقم UID صحيح يتكون من 5 إلى 15 رقماً.',
      privacyNote: 'بيانات حقيقية فقط. لا نُخمّن تاريخ الإنشاء من مستوى اللاعب أبداً.',
    },
    loading: {
      title: 'جاري البحث عن بيانات الحساب المباشرة',
      subtitle: 'يتم الآن التحقق من بيانات حساب فري فاير المباشرة لهذا المعرّف.',
    },
    result: {
      verifiedLabel: 'تاريخ إنشاء موثّق',
      partialLabel: 'تاريخ الإنشاء غير متاح',
      nickname: 'اسم اللاعب',
      uid: 'معرّف اللاعب (UID)',
      level: 'مستوى الحساب',
      region: 'المنطقة',
      creationDate: 'تاريخ إنشاء الحساب',
      accountAge: 'عمر الحساب',
      totalDays: 'إجمالي الأيام منذ الإنشاء',
      years: 'سنوات',
      months: 'أشهر',
      days: 'أيام',
      extraTitle: 'تفاصيل إضافية للحساب',
      lastLogin: 'آخر تسجيل دخول',
      likes: 'الإعجابات',
      badges: 'الشارات',
      guild: 'الكلان / النقابة',
      version: 'إصدار اللعبة',
      signature: 'نبذة',
      primeLevel: 'مستوى برايم',
      shortAgeLabel: 'العمر',
      copyBio: 'نسخ النبذة',
      bioUnavailable: 'لم يُرجع المزود نبذة لهذا الحساب.',
      refreshData: 'إعادة تحديث البيانات',
      refreshingData: 'جاري التحديث...',
      themePurple: 'بنفسجي',
      themeGold: 'ذهبي',
      unavailableDate: 'لم يُرجعه المزود',
      unavailableDateHelp:
        'أعاد المزود بيانات الملف الشخصي بدون طابع زمني موثّق لتاريخ الإنشاء. نحن لا نُقدّر التواريخ من المستوى أبداً.',
      sourceLabel: 'حالة البيانات',
      verifiedSource: 'بيانات مباشرة موثّقة',
      copyUid: 'نسخ UID',
      copyNickname: 'نسخ الاسم',
      copyCreationDate: 'نسخ تاريخ الإنشاء',
      copied: 'تم النسخ',
      copySummary: 'نسخ الملخص',
      shareLink: 'مشاركة الرابط',
      linkCopied: 'تم نسخ الرابط',
      saveAccount: 'حفظ الحساب',
      savedAccount: 'تم الحفظ',
      checkAnother: 'فحص حساب آخر',
      signInToSave: 'سجّل الدخول عبر Google لحفظ الحسابات وسجل البحث.',
      notProvided: 'غير متوفر',
    },
    error: {
      titleNotFound: 'الحساب غير موجود',
      titleUnavailable: 'البيانات المباشرة غير متاحة حالياً',
      titleRateLimited: 'تم تجاوز حد الطلبات',
      genericHint:
        'جرّب تحديد منطقة السيرفر الصحيحة لهذا المعرّف، أو أعد المحاولة بعد قليل.',
      attemptedLabel: 'المصادر المفحوصة',
      retryButton: 'إعادة المحاولة',
      honestyNote:
        'لا يقوم KARIZMA FF CHECKER بعرض أي بيانات مزيفة أو تقديرات غير حقيقية لتاريخ الإنشاء.',
    },
    history: {
      title: 'سجل البحث',
      subtitle: 'آخر عمليات فحص حسابات فري فاير المرتبطة بحسابك في Google.',
      signInTitle: 'سجّل الدخول لحفظ سجل البحث',
      signInBody:
        'اربط حسابك عبر Google لتسجيل جميع عمليات الفحص الموثقة والرجوع إليها في أي وقت.',
      emptyTitle: 'لا توجد عمليات فحص بعد',
      emptyBody: 'قم بأول عملية فحص لمعرّف UID وستظهر هنا تلقائياً.',
      emptyAction: 'الانتقال للفاحص',
      colPlayer: 'اللاعب',
      colUid: 'UID',
      colRegion: 'المنطقة',
      colLevel: 'المستوى',
      colAge: 'عمر الحساب',
      colChecked: 'وقت الفحص',
      colActions: 'إجراءات',
      recheck: 'فحص',
      remove: 'حذف',
      refresh: 'تحديث',
      unavailable: 'غير متاح',
    },
    saved: {
      title: 'الحسابات المحفوظة',
      subtitle: 'حساباتك المثبّتة مع تتبع مباشر للعمر وملاحظاتك الخاصة.',
      signInTitle: 'سجّل الدخول لحفظ حساباتك المفضلة',
      signInBody:
        'احفظ حسابك الأساسي أو حسابات أصدقائك مع ملاحظات خاصة متزامنة عبر جميع أجهزتك.',
      emptyTitle: 'لا توجد حسابات محفوظة بعد',
      emptyBody: 'افحص أي معرّف UID واضغط على حفظ الحساب لتثبيته هنا.',
      notePlaceholder: 'أضف ملاحظة خاصة (حتى 200 حرف)...',
      saveNote: 'حفظ الملاحظة',
      noteSaved: 'تم الحفظ',
      remove: 'حذف',
      recheck: 'تحديث مباشر',
      createdOn: 'أُنشئ في',
      totalDaysLabel: 'يوم إجمالي',
    },
    about: {
      title: 'كيف نتحقق من عمر الحساب',
      subtitle: 'مبني على أساس الصدق التام في البيانات والتحقق الدقيق من تاريخ الإنشاء.',
      steps: [
        {
          title: '01. تحقق مباشر وآمن',
          body: 'يُفحص معرّف UID بأمان عبر الخادم لجلب أحدث بيانات الحساب المطابقة تماماً للاعب المطلوب.',
        },
        {
          title: '02. التحقق من الطابع الزمني',
          body: 'نقبل فقط أوقات الإنشاء الحقيقية (من أغسطس 2017 فما بعد) ونرفض أي قيم ناقصة أو غير صالحة.',
        },
        {
          title: '03. حساب تقويمي دقيق',
          body: 'يتم حساب عمر الحساب بالسنوات والأشهر والأيام وإجمالي الأيام المنقضية بتوقيت UTC مع احتساب السنوات الكبيسة وأطوال الأشهر بدقة.',
        },
      ],
      disclaimer:
        'هذا الموقع أداة مستقلة وغير تابع لشركة Garena Free Fire أو لأي متجر ألعاب خارجي.',
    },
    admin: {
      badge: 'لوحة تحكم محمية',
      title: 'لوحة التحكم',
      subtitle: 'مركز إدارة خاص متاح حصرياً لمدير الموقع المصرّح له.',
      refresh: 'تحديث البيانات',
      refreshing: 'جاري التحديث...',
      providersTitle: 'إدارة وحالة مزودي الـ API',
      providersBody:
        'ترتيب وحالة مزودي البيانات وإحصائيات الطلبات المباشرة على الخادم. المفاتيح السرية والروابط الخاصة لا تُرسل للمتصفح أبداً.',
      adminOnlyNote: 'وصول محمي بتحقق من الخادم',
      statusActive: 'بوابة نشطة',
      statusConfigured: 'مُفعّل',
      statusNotSet: 'اختياري (غير مضاف)',
      statusDisabled: 'معطّل',
      customEnvLabel: 'المزود الخاص',
      globInfoLabel: 'احتياطي Glob-Info',
      loadError: 'تعذّر تحميل بيانات لوحة التحكم حالياً.',
    },
    footer: {
      tagline: 'KARIZMA FF CHECKER — فاحص مستقل لعمر حسابات فري فاير.',
      independent: 'غير تابع لشركة Garena Free Fire أو لأي متجر.',
      copyright: '© 2026 KARIZMA FF CHECKER',
    },
  },
};
