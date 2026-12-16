import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { PlatformSettings, SubscriptionPlan } from '../types';
import { api } from './api';
import {
  AR_MESSAGES,
  EN_MESSAGES,
  getWorldLanguagesList,
  type TranslationKey,
  type WorldLanguageOption,
} from './i18nData';

const LANG_STORAGE_KEY = 'maxxstram_lang_code';
const LANG_CACHE_PREFIX = 'maxxstram_i18n_cache_v3_';

interface TranslatedPlanData {
  title: string;
  subtitle: string;
  quality: string;
  features: string[];
}

interface I18nContextValue {
  lang: string;
  langDisplayName: string;
  isRtl: boolean;
  isTranslating: boolean;
  translationError: string;
  worldLanguages: WorldLanguageOption[];
  t: (key: TranslationKey, vars?: Record<string, string | number>) => string;
  translatePlan: (plan: SubscriptionPlan) => SubscriptionPlan;
  translateWalletNote: (note: string) => string;
  changeLanguage: (
    code: string,
    customDisplayName?: string,
    plansToTranslate?: SubscriptionPlan[],
    walletNote?: string,
  ) => Promise<void>;
  autoDetectAndTranslate: (
    plansToTranslate?: SubscriptionPlan[],
    walletNote?: string,
  ) => Promise<void>;
}

const I18nContext = createContext<I18nContextValue | null>(null);

interface CachedTranslationBundle {
  signature: string;
  strings: Record<string, string>;
  plans: Record<string, TranslatedPlanData>;
  walletNote: string;
  rtl: boolean;
  displayName?: string;
}

function buildContentSignature(plans: SubscriptionPlan[], walletNote: string): string {
  const planStr = plans
    .map((p) => `${p.id}:${p.title}:${p.subtitle}:${p.quality}:${p.features.join('|')}`)
    .join(';');
  return `${Object.keys(EN_MESSAGES).length}::${walletNote}::${planStr}`;
}

function detectUrlLanguage(): string | null {
  try {
    const param = new URLSearchParams(window.location.search).get('lang');
    if (!param) return null;
    const short = param.trim().toLowerCase().split('-')[0];
    if (short === 'ar' || short === 'en') return short;
    return null;
  } catch {
    return null;
  }
}

function detectInitialBrowserLanguage(): string | null {
  try {
    const raw = (navigator.language || (navigator.languages && navigator.languages[0]) || 'en')
      .trim()
      .toLowerCase();
    const short = raw.split('-')[0];
    if (!short || short === 'en') return null;
    return short;
  } catch {
    return null;
  }
}

export const I18nProvider: React.FC<{
  plans: SubscriptionPlan[];
  settings: PlatformSettings;
  children: React.ReactNode;
}> = ({ plans, settings, children }) => {
  const worldLanguages = useMemo(() => getWorldLanguagesList(), []);

  const [lang, setLang] = useState<string>(() => {
    const urlLang = detectUrlLanguage();
    if (urlLang) return urlLang;
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    return saved || 'en';
  });
  const [langDisplayName, setLangDisplayName] = useState<string>('English');
  const [isRtl, setIsRtl] = useState<boolean>(false);
  const [isTranslating, setIsTranslating] = useState<boolean>(false);
  const [translationError, setTranslationError] = useState<string>('');
  const [dynamicStrings, setDynamicStrings] = useState<Record<string, string>>(EN_MESSAGES);
  const [translatedPlansMap, setTranslatedPlansMap] = useState<Record<string, TranslatedPlanData>>(
    {},
  );
  const [translatedWalletNote, setTranslatedWalletNote] = useState<string>('');
  const lastTranslatedSigRef = useRef<string>('');
  const didAutoDetectOnFirstVisitRef = useRef<boolean>(false);

  const applyDocumentDirection = useCallback(
    (code: string, rtl: boolean) => {
      document.documentElement.lang = code;
      document.documentElement.dir = rtl ? 'rtl' : 'ltr';
      setIsRtl(rtl);

      const brand = settings.brandName || 'Maxxstram';
      const isArabic = code === 'ar' || code.startsWith('ar-');
      document.title = isArabic
        ? `اشتراكات IPTV 4K السنوية | ${brand} - الدفع بـ USDT`
        : `IPTV 4K Annual Plans | ${brand} - Buy with USDT`;

      const descMeta = document.querySelector('meta[name="description"]');
      if (descMeta) {
        descMeta.setAttribute(
          'content',
          isArabic
            ? `اشتراكات IPTV 4K بجودة عالية من ${brand}. أكثر من 18,500 قناة مباشرة و68,000 فيلم ومسلسل مع تفعيل فوري عبر Binance Pay (USDT).`
            : 'Premium 4K IPTV annual subscriptions. 18K+ channels, instant activation, Binance Pay. 365-day plans from $6 USDT. Buy now & stream worldwide.',
        );
      }

      const canonical = document.querySelector('link[rel="canonical"]');
      if (canonical) {
        canonical.setAttribute(
          'href',
          isArabic ? 'https://www.maxxstram.com/?lang=ar' : 'https://www.maxxstram.com/',
        );
      }
    },
    [settings.brandName],
  );

  const changeLanguage = useCallback(
    async (
      rawCode: string,
      customDisplayName?: string,
      plansOverride?: SubscriptionPlan[],
      walletOverride?: string,
    ) => {
      const code = rawCode.trim() || 'en';
      const normalized = code.toLowerCase();
      setTranslationError('');

      if (normalized === 'en' || normalized.startsWith('en-')) {
        setLang('en');
        setLangDisplayName('English');
        setDynamicStrings(EN_MESSAGES);
        setTranslatedPlansMap({});
        setTranslatedWalletNote('');
        lastTranslatedSigRef.current = '';
        localStorage.setItem(LANG_STORAGE_KEY, 'en');
        applyDocumentDirection('en', false);
        return;
      }

      const activePlans = plansOverride ?? plans;
      const activeWalletNote = walletOverride ?? settings.binanceWalletNote;
      const signature = buildContentSignature(activePlans, activeWalletNote);
      const foundOption = worldLanguages.find((l) => l.code === normalized);
      const displayLabel = customDisplayName || foundOption?.nativeName || foundOption?.name || code;

      // Check local browser cache first with signature validation
      const cacheKey = `${LANG_CACHE_PREFIX}${normalized}`;
      const cachedRaw = localStorage.getItem(cacheKey);
      if (cachedRaw) {
        try {
          const parsed = JSON.parse(cachedRaw) as CachedTranslationBundle;
          if (parsed.signature === signature) {
            setLang(normalized);
            setLangDisplayName(parsed.displayName || displayLabel);
            setDynamicStrings({ ...EN_MESSAGES, ...parsed.strings });
            setTranslatedPlansMap(parsed.plans || {});
            setTranslatedWalletNote(parsed.walletNote || '');
            lastTranslatedSigRef.current = `${normalized}::${signature}`;
            localStorage.setItem(LANG_STORAGE_KEY, normalized);
            applyDocumentDirection(normalized, parsed.rtl);
            return;
          }
        } catch (err) {
          console.warn(`Failed to parse translation cache for ${normalized}:`, err);
          // Proceed to fetch fresh translation
        }
      }

      // If switching to Arabic, immediately show built-in UI strings while translating dynamic plans
      if (normalized === 'ar' || normalized.startsWith('ar-')) {
        setDynamicStrings(AR_MESSAGES);
        setLang('ar');
        setLangDisplayName('العربية');
        localStorage.setItem(LANG_STORAGE_KEY, 'ar');
        applyDocumentDirection('ar', true);
      }

      // Local translation only - no API calls
      // Only Arabic (ar) is fully supported beyond English
      if (normalized === 'ar' || normalized.startsWith('ar-')) {
        const bundle: CachedTranslationBundle = {
          signature,
          strings: AR_MESSAGES,
          plans: {},
          walletNote: '',
          rtl: true,
          displayName: 'العربية',
        };
        localStorage.setItem(cacheKey, JSON.stringify(bundle));
        lastTranslatedSigRef.current = `${normalized}::${signature}`;
        
        setTranslatedPlansMap({});
        setTranslatedWalletNote('');
        setIsTranslating(false);
        return;
      }

      // For any other language, fall back to English
      setLang('en');
      setLangDisplayName('English');
      setDynamicStrings(EN_MESSAGES);
      setTranslatedPlansMap({});
      setTranslatedWalletNote('');
      lastTranslatedSigRef.current = '';
      localStorage.setItem(LANG_STORAGE_KEY, 'en');
      applyDocumentDirection('en', false);
      setIsTranslating(false);
      setTranslationError('Only English and Arabic are currently available.');
    },
    [applyDocumentDirection, plans, settings.binanceWalletNote, worldLanguages],
  );

  // Sync saved non-English language OR auto-detect browser language on first visit
  const currentSig = useMemo(
    () => buildContentSignature(plans, settings.binanceWalletNote),
    [plans, settings.binanceWalletNote],
  );

  useEffect(() => {
    if (plans.length === 0) return;

    const urlLang = detectUrlLanguage();
    if (!urlLang) {
      const saved = localStorage.getItem(LANG_STORAGE_KEY);
      if (!saved && !didAutoDetectOnFirstVisitRef.current) {
        didAutoDetectOnFirstVisitRef.current = true;
        const detected = detectInitialBrowserLanguage();
        if (detected) {
          changeLanguage(detected, undefined, plans, settings.binanceWalletNote);
          return;
        }
      }
    }

    if (lang !== 'en') {
      const targetSig = `${lang}::${currentSig}`;
      if (lastTranslatedSigRef.current !== targetSig && !isTranslating) {
        changeLanguage(lang, undefined, plans, settings.binanceWalletNote);
      }
    }
  }, [plans, settings.binanceWalletNote, lang, currentSig, isTranslating, changeLanguage]);

  useEffect(() => {
    if (lang === 'en') {
      applyDocumentDirection('en', false);
    }
  }, [lang, applyDocumentDirection]);

  const autoDetectAndTranslate = useCallback(
    async (plansOverride?: SubscriptionPlan[], walletOverride?: string) => {
      const browserLang = (navigator.language || 'en').toLowerCase();
      const shortCode = browserLang.split('-')[0] || 'en';
      await changeLanguage(shortCode, undefined, plansOverride, walletOverride);
    },
    [changeLanguage],
  );

  const t = useCallback(
    (key: TranslationKey, vars?: Record<string, string | number>): string => {
      let template = dynamicStrings[key] || EN_MESSAGES[key] || key;
      if (vars) {
        for (const [k, v] of Object.entries(vars)) {
          template = template.replaceAll(`{${k}}`, String(v));
        }
      }
      return template;
    },
    [dynamicStrings],
  );

  const translatePlan = useCallback(
    (plan: SubscriptionPlan): SubscriptionPlan => {
      if (lang === 'en') return plan;
      const tr = translatedPlansMap[plan.id];
      if (!tr) return plan;
      return {
        ...plan,
        title: tr.title || plan.title,
        subtitle: tr.subtitle || plan.subtitle,
        quality: tr.quality || plan.quality,
        features: tr.features && tr.features.length > 0 ? tr.features : plan.features,
      };
    },
    [lang, translatedPlansMap],
  );

  const translateWalletNote = useCallback(
    (note: string): string => {
      if (lang === 'en') return note;
      return translatedWalletNote || note;
    },
    [lang, translatedWalletNote],
  );

  return (
    <I18nContext.Provider
      value={{
        lang,
        langDisplayName,
        isRtl,
        isTranslating,
        translationError,
        worldLanguages,
        t,
        translatePlan,
        translateWalletNote,
        changeLanguage,
        autoDetectAndTranslate,
      }}
    >
      {children}
    </I18nContext.Provider>
  );
};

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error('useI18n must be used within I18nProvider');
  }
  return ctx;
}
