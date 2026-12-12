import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Globe, Loader2, Search, Sparkles } from 'lucide-react';
import { useI18n } from '../lib/i18nWrapper';

export const LanguageSwitcher: React.FC = () => {
  const {
    lang,
    langDisplayName,
    isRtl,
    isTranslating,
    translationError,
    worldLanguages,
    t,
    changeLanguage,
    autoDetectAndTranslate,
  } = useI18n();

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const filteredLanguages = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return worldLanguages;
    return worldLanguages.filter(
      (l) =>
        l.name.toLowerCase().includes(q) ||
        l.nativeName.toLowerCase().includes(q) ||
        l.code.toLowerCase().includes(q),
    );
  }, [query, worldLanguages]);

  const handleSelect = async (code: string, displayName?: string) => {
    setOpen(false);
    setQuery('');
    await changeLanguage(code, displayName);
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex h-9 sm:h-10 items-center gap-1 sm:gap-1.5 rounded-xl border border-zinc-200 bg-white px-2.5 sm:px-3 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 hover:text-zinc-900 transition-colors whitespace-nowrap shrink-0"
        aria-expanded={open}
        aria-label={t('lang.button')}
      >
        {isTranslating ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin text-blue-700 shrink-0" />
        ) : (
          <Globe className="h-3.5 w-3.5 text-blue-700 shrink-0" />
        )}
        <span className="max-w-[56px] sm:max-w-[96px] truncate">
          {isTranslating ? t('lang.translating') : langDisplayName}
        </span>
        <ChevronDown className="h-3.5 w-3.5 text-zinc-400 shrink-0" />
      </button>

      {open && (
        <div
          className={`absolute mt-2 w-[min(18rem,calc(100vw-1.5rem))] rounded-2xl border border-zinc-200 bg-white shadow-xl z-50 overflow-hidden ${
            isRtl ? 'left-0' : 'right-0'
          }`}
        >
          <div className="p-2.5 border-b border-zinc-100 space-y-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t('lang.searchPlaceholder')}
                autoFocus
                className="w-full rounded-lg border border-zinc-200 bg-[#F8FAFC] pl-8 pr-3 py-2 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-blue-700 focus:bg-white focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={async () => {
                setOpen(false);
                await autoDetectAndTranslate();
              }}
              className="w-full flex items-center justify-center gap-1.5 rounded-lg bg-blue-50 px-3 py-1.5 text-[11px] font-semibold text-blue-700 hover:bg-blue-100 transition-colors"
            >
              <Sparkles className="h-3 w-3" />
              <span>{t('lang.autoDetect')}</span>
            </button>
          </div>

          {translationError && (
            <div className="px-3 py-2 bg-rose-50 text-[11px] text-rose-700 border-b border-rose-100">
              {translationError}
            </div>
          )}

          <div className="max-h-64 overflow-y-auto divide-y divide-zinc-50 p-1">
            {filteredLanguages.map((item) => {
              const active = lang === item.code;
              return (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => handleSelect(item.code, item.nativeName)}
                  className={`w-full flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-xs transition-colors ${
                    active ? 'bg-blue-50 text-blue-700 font-semibold' : 'text-zinc-700 hover:bg-zinc-50'
                  }`}
                >
                  <div className="min-w-0">
                    <span className="block truncate">{item.nativeName}</span>
                    <span className="block text-[10px] text-zinc-400 truncate">
                      {item.name} · {item.code.toUpperCase()}
                    </span>
                  </div>
                  {active && <Check className="h-3.5 w-3.5 shrink-0 text-blue-700" />}
                </button>
              );
            })}

            {query.trim().length >= 2 && (
              <button
                type="button"
                onClick={() => handleSelect(query.trim(), query.trim())}
                className="w-full flex items-center gap-2 rounded-lg px-3 py-2.5 text-left text-xs font-semibold text-blue-700 hover:bg-blue-50 transition-colors"
              >
                <Globe className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{t('lang.translateCustom', { query: query.trim() })}</span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
