import React from 'react';
import { useTranslation } from 'react-i18next';
import type { SubscriptionPlan, PlatformSettings } from '../types';

interface I18nProviderProps {
  plans: SubscriptionPlan[];
  settings: PlatformSettings;
  children: React.ReactNode;
}

interface WorldLanguageOption {
  code: string;
  name: string;
  nativeName: string;
  rtl?: boolean;
}

// Available languages (local only - no API)
const AVAILABLE_LANGUAGES: WorldLanguageOption[] = [
  { code: 'en', name: 'English', nativeName: 'English', rtl: false },
  { code: 'ar', name: 'Arabic', nativeName: 'العربية', rtl: true },
  { code: 'fr', name: 'French', nativeName: 'Français', rtl: false },
  { code: 'es', name: 'Spanish', nativeName: 'Español', rtl: false },
  { code: 'it', name: 'Italian', nativeName: 'Italiano', rtl: false },
  { code: 'ru', name: 'Russian', nativeName: 'Русский', rtl: false },
];

// Simple wrapper that passes through children
// All translation logic is now handled by react-i18next hooks
export function I18nProvider({ children }: I18nProviderProps) {
  return <>{children}</>;
}

// Hook for using translations - replaces useI18n
export function useI18n() {
  const { t, i18n } = useTranslation();
  
  return {
    t: (key: string, vars?: Record<string, string | number>) => {
      return vars ? t(key, vars) : t(key);
    },
    lang: i18n.language,
    langDisplayName: 
      i18n.language === 'ar' ? 'العربية' : 
      i18n.language === 'fr' ? 'Français' : 
      i18n.language === 'es' ? 'Español' :
      i18n.language === 'it' ? 'Italiano' :
      i18n.language === 'ru' ? 'Русский' :
      'English',
    isRtl: i18n.language === 'ar' || i18n.dir() === 'rtl',
    isTranslating: false,
    translationError: '',
    worldLanguages: AVAILABLE_LANGUAGES,
    changeLanguage: async (code: string, _displayName?: string) => {
      // Support en, ar, fr, es, it, ru
      let targetLang = 'en';
      if (code.startsWith('ar')) targetLang = 'ar';
      else if (code.startsWith('fr')) targetLang = 'fr';
      else if (code.startsWith('es')) targetLang = 'es';
      else if (code.startsWith('it')) targetLang = 'it';
      else if (code.startsWith('ru')) targetLang = 'ru';
      
      await i18n.changeLanguage(targetLang);
      // Set document direction
      document.documentElement.lang = targetLang;
      document.documentElement.dir = targetLang === 'ar' ? 'rtl' : 'ltr';
    },
    autoDetectAndTranslate: async () => {
      // Auto-detection is already handled by i18next-browser-languagedetector
      const detectedLang = i18n.language;
      let targetLang = 'en';
      if (detectedLang.startsWith('ar')) targetLang = 'ar';
      else if (detectedLang.startsWith('fr')) targetLang = 'fr';
      else if (detectedLang.startsWith('es')) targetLang = 'es';
      else if (detectedLang.startsWith('it')) targetLang = 'it';
      else if (detectedLang.startsWith('ru')) targetLang = 'ru';
      
      await i18n.changeLanguage(targetLang);
      document.documentElement.lang = targetLang;
      document.documentElement.dir = targetLang === 'ar' ? 'rtl' : 'ltr';
    },
    translatePlan: (plan: SubscriptionPlan) => plan, // No translation needed for plans
    translateWalletNote: (note: string) => note, // No translation needed
  };
}
