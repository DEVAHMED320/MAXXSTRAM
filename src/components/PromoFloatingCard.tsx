import React, { useState } from 'react';
import { Check, ChevronDown, ChevronUp, Copy, Minus, Tag, X } from 'lucide-react';
import { useI18n } from '../lib/i18nWrapper';
import type { PlatformSettings, PublicPromoInfo } from '../types';

interface PromoFloatingCardProps {
  settings: PlatformSettings;
  activePromos: PublicPromoInfo[];
}

export const PromoFloatingCard: React.FC<PromoFloatingCardProps> = ({
  settings,
  activePromos,
}) => {
  const { t, isRtl } = useI18n();
  const [closed, setClosed] = useState(false);
  const [minimized, setMinimized] = useState(true);
  const [copiedCode, setCopiedCode] = useState('');

  if (settings.promoBannerEnabled === false || activePromos.length === 0 || closed) {
    return null;
  }

  const bestDiscount = Math.max(...activePromos.map((p) => p.discountPercent));

  const handleCopy = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      window.setTimeout(() => setCopiedCode(''), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  if (minimized) {
    return (
      <div
        className={`fixed bottom-3 sm:bottom-4 ${
          isRtl ? 'right-3 sm:right-4' : 'left-3 sm:left-4'
        } z-40 max-w-[calc(100vw-6rem)] sm:max-w-[300px]`}
      >
        <div className="inline-flex h-10 sm:h-11 max-w-full items-center gap-1 rounded-xl border border-blue-200 bg-white/95 backdrop-blur-md p-1 shadow-lg">
          <button
            type="button"
            onClick={() => setMinimized(false)}
            aria-label={t('promo.expand')}
            className="inline-flex h-8 sm:h-9 min-w-0 items-center gap-1.5 rounded-lg bg-blue-50 px-2.5 sm:px-3 text-xs font-bold text-blue-700 hover:bg-blue-100 transition-colors"
          >
            <Tag className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate font-mono">-{bestDiscount}%</span>
            <ChevronUp className="h-3.5 w-3.5 shrink-0" />
          </button>
          <button
            type="button"
            onClick={() => setClosed(true)}
            aria-label={t('promo.close')}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-zinc-400 hover:bg-zinc-100 hover:text-zinc-800 transition-colors"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <aside
      aria-label={t('promo.cardTitle')}
      className={`fixed bottom-[60px] sm:bottom-4 left-3 right-3 sm:left-auto sm:right-auto ${
        isRtl ? 'sm:right-4' : 'sm:left-4'
      } z-40 mx-auto sm:mx-0 w-auto max-w-[calc(100vw-1.5rem)] sm:max-w-[360px] sm:w-[310px]`}
    >
      <div className="rounded-2xl border border-blue-200/90 bg-white/95 backdrop-blur-md shadow-[0_12px_32px_rgba(15,23,42,0.14)] overflow-hidden">
        {/* Card Header with Minimize (Réduire) & Close (X) */}
        <div className="flex items-center justify-between gap-2 border-b border-zinc-100 bg-gradient-to-r from-blue-700 to-indigo-700 px-3.5 py-2.5 text-white">
          <div className="flex items-center gap-2 min-w-0">
            <Tag className="h-3.5 w-3.5 shrink-0 text-amber-300" />
            <span className="text-xs font-bold truncate">
              {settings.promoBannerTitle?.trim() || t('promo.cardTitle')}
            </span>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setMinimized(true)}
              aria-label={t('promo.minimize')}
              title={t('promo.minimize')}
              className="inline-flex h-6 w-6 items-center justify-center rounded-md text-white/85 hover:bg-white/15 hover:text-white transition-colors"
            >
              <Minus className="h-3.5 w-3.5 hidden sm:block" />
              <ChevronDown className="h-3.5 w-3.5 sm:hidden" />
            </button>
            <button
              type="button"
              onClick={() => setClosed(true)}
              aria-label={t('promo.close')}
              title={t('promo.close')}
              className="inline-flex h-6 w-6 items-center justify-center rounded-md text-white/85 hover:bg-white/15 hover:text-white transition-colors"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-3.5 space-y-2.5">
          <p className="text-[11px] text-zinc-600 leading-relaxed">{t('promo.cardDesc')}</p>

          <div className="space-y-1.5 max-h-36 overflow-y-auto">
            {activePromos.map((promo) => (
              <div
                key={promo.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-zinc-200 bg-[#F8FAFC] px-2.5 py-2"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-mono text-xs font-extrabold text-zinc-900 tracking-wide truncate select-all">
                    {promo.code}
                  </span>
                  <span className="rounded-md bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 font-mono text-[10px] font-bold text-emerald-700 shrink-0 tabular-nums">
                    -{promo.discountPercent}%
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy(promo.code)}
                  className="inline-flex h-7 items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2 text-[11px] font-semibold text-zinc-700 hover:bg-blue-50 hover:text-blue-700 hover:border-blue-200 transition-colors shrink-0"
                >
                  {copiedCode === promo.code ? (
                    <>
                      <Check className="h-3 w-3 text-emerald-600" />
                      <span>{t('checkout.copied')}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" />
                      <span>{t('promo.copyCode')}</span>
                    </>
                  )}
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </aside>
  );
};
