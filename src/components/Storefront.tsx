import React, { useEffect, useMemo, useState } from 'react';
import { ArrowUpLeft, ArrowUpRight, Check, Tv } from 'lucide-react';
import { useI18n } from '../lib/i18nWrapper';
import { Analytics } from '../lib/analytics-api';
import { formatCurrency, formatPerYearLabel } from '../lib/currency';
import type { PlatformSettings, PlanCategory, SubscriptionPlan, UserProfile } from '../types';
import { BrandMark } from './BrandMark';
import { HeroShowcase } from './HeroShowcase';
import { LanguageSwitcher } from './LanguageSwitcher';

interface StorefrontProps {
  plans: SubscriptionPlan[];
  settings: PlatformSettings;
  user: UserProfile | null;
  onSelectPlan: (plan: SubscriptionPlan) => void;
  onOpenAccount: () => void;
  onOpenAdmin: () => void;
}

const CATEGORY_TEXT_TONE: Record<PlanCategory, string> = {
  top: 'text-blue-700',
  popular: 'text-amber-700',
  new: 'text-emerald-700',
  standard: 'text-zinc-500',
};

export const Storefront: React.FC<StorefrontProps> = ({
  plans,
  settings,
  user,
  onSelectPlan,
  onOpenAccount,
  onOpenAdmin,
}) => {
  const { t, translatePlan, isRtl } = useI18n();
  const [filter, setFilter] = useState<'all' | 'top' | 'popular' | 'new' | 'standard'>('all');
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  const localizedPlans = useMemo(() => plans.map(translatePlan), [plans, translatePlan]);

  const { topList, compactList } = useMemo(() => {
    const categoryOrder: Record<PlanCategory, number> = {
      top: 0,
      popular: 1,
      new: 2,
      standard: 3,
    };
    // Sort plans by category then displayOrder with deterministic tie-breaker
    const sortedPlans = [...localizedPlans].sort((a, b) => {
      const catDiff = (categoryOrder[a.category] ?? 9) - (categoryOrder[b.category] ?? 9);
      if (catDiff !== 0) return catDiff;
      const orderA =
        typeof a.displayOrder === 'number' && Number.isFinite(a.displayOrder) && a.displayOrder > 0
          ? a.displayOrder
          : 999;
      const orderB =
        typeof b.displayOrder === 'number' && Number.isFinite(b.displayOrder) && b.displayOrder > 0
          ? b.displayOrder
          : 999;
      if (orderA !== orderB) return orderA - orderB;
      return (a.createdAt || '').localeCompare(b.createdAt || '');
    });

    const tops = sortedPlans.filter((p) => p.category === 'top');
    const others = sortedPlans.filter((p) => p.category !== 'top');
    if (filter === 'top') return { topList: tops, compactList: [] };
    if (filter === 'all') return { topList: tops, compactList: others };
    return { topList: [], compactList: others.filter((p) => p.category === filter) };
  }, [localizedPlans, filter]);

  // Reset broken plan image flags when plans update so edited images retry loading
  useEffect(() => {
    setBrokenImages((prev): Record<string, boolean> => (prev.hero ? { hero: true } : {}));
  }, [plans]);

  // Track plans view
  useEffect(() => {
    if (localizedPlans.length > 0) {
      localizedPlans.slice(0, 3).forEach(plan => {
        Analytics.planView(plan.id, plan.title);
      });
    }
  }, [localizedPlans]);

  const markImageBroken = (key: string) => {
    setBrokenImages((prev) => ({ ...prev, [key]: true }));
  };

  const categoryLabel = (cat: PlanCategory) => {
    if (cat === 'top') return t('cat.top');
    if (cat === 'popular') return t('cat.popular');
    if (cat === 'new') return t('cat.new');
    return t('cat.standard');
  };

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-clip bg-[#F8FAFC] text-[#111827]">
      {/* Clean Sticky Header */}
      <header className="sticky top-0 z-50 w-full border-b border-zinc-200 bg-white/95 backdrop-blur-sm shadow-sm">
        <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-2 sm:gap-6 px-3 sm:px-6 py-2 sm:py-3">
          <a href="#hero" className="inline-flex items-center shrink-0 transition-opacity duration-200 hover:opacity-85">
            <BrandMark brandName={settings.brandName} />
          </a>

          <nav className="hidden md:flex items-center gap-7 lg:gap-9 text-sm font-semibold text-zinc-700">
            <a
              href="#hero"
              className="relative hover:text-blue-700 transition-colors whitespace-nowrap shrink-0 group"
            >
              <span className="relative z-10">{t('nav.home')}</span>
              <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-blue-700 transition-all duration-300 group-hover:w-full"></span>
            </a>
            <a
              href="#catalog"
              className="relative hover:text-blue-700 transition-colors whitespace-nowrap shrink-0 group"
            >
              <span className="relative z-10">{t('nav.subscriptions')}</span>
              <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-blue-700 transition-all duration-300 group-hover:w-full"></span>
            </a>
            <a
              href="#binance-flow"
              className="relative hover:text-blue-700 transition-colors whitespace-nowrap shrink-0 group"
            >
              <span className="relative z-10">{t('nav.payment')}</span>
              <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-blue-700 transition-all duration-300 group-hover:w-full"></span>
            </a>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0 min-w-0">
            <LanguageSwitcher />
            <button
              type="button"
              onClick={onOpenAccount}
              aria-label={t('nav.account')}
              className="inline-flex h-9 sm:h-10 items-center justify-center gap-1.5 sm:gap-2 rounded-xl bg-blue-600 px-2.5 sm:px-4 text-xs sm:text-sm font-semibold text-white shadow-sm hover:bg-blue-700 transition-colors whitespace-nowrap"
            >
              <svg className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
              <span className="hidden sm:inline">{t('nav.account')}</span>
            </button>
          </div>
        </div>

        {/* Mobile Quick Navigation Strip */}
        <nav className="flex md:hidden items-center justify-around border-t border-zinc-100 bg-zinc-50/90 px-2 py-1.5 text-[11px] font-semibold text-zinc-600">
          <a href="#hero" className="rounded-lg px-2.5 py-1 hover:bg-white hover:text-blue-700 transition-colors whitespace-nowrap">
            {t('nav.home')}
          </a>
          <a href="#catalog" className="rounded-lg px-2.5 py-1 hover:bg-white hover:text-blue-700 transition-colors whitespace-nowrap">
            {t('nav.subscriptions')}
          </a>
          <a href="#binance-flow" className="rounded-lg px-2.5 py-1 hover:bg-white hover:text-blue-700 transition-colors whitespace-nowrap">
            {t('nav.payment')}
          </a>
        </nav>
      </header>

      {/* Section 1: Clean Modern Hero */}
      <section id="hero" className="relative border-b border-zinc-200 bg-gradient-to-b from-white to-blue-50/30 overflow-hidden flex items-center">

        <div className="relative z-10 mx-auto w-full max-w-7xl px-4 sm:px-6 py-5 sm:py-9 lg:py-11">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-6 lg:gap-8">
            {/* Hero Content */}
            <div className="lg:col-span-5 text-center lg:text-start space-y-3 sm:space-y-4 min-w-0">
              {/* Badge */}
              <div className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-blue-600/10 to-indigo-600/10 border border-blue-200/50 px-3.5 py-1.5 text-xs sm:text-sm font-semibold text-blue-700">
                <span className="inline-flex rounded-full h-2 w-2 bg-blue-600 shrink-0"></span>
                <span>{t('hero.kicker')}</span>
              </div>

              {/* Main Title */}
              <h1
                className="font-display font-black text-zinc-900 leading-[1.15] break-words"
                style={{
                  fontSize: 'clamp(1.65rem, 4.2vw, 2.75rem)',
                  textWrap: 'balance',
                }}
              >
                {t('hero.title')}
              </h1>

              {/* Subtitle */}
              <p className="mx-auto lg:mx-0 text-sm sm:text-base text-zinc-600 leading-relaxed max-w-xl">
                {t('hero.subtitle')}
              </p>

              {/* Feature Pills */}
              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-2">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-white/80 border border-emerald-200/60 px-3 py-1.5 text-xs font-medium text-emerald-700">
                  <Check className="h-3 w-3 shrink-0" />
                  <span>Secure Payment</span>
                </div>
                <div className="inline-flex items-center gap-1.5 rounded-full bg-white/80 border border-blue-200/60 px-3 py-1.5 text-xs font-medium text-blue-700">
                  <svg className="h-3 w-3 shrink-0" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M11.3 1.046A1 1 0 0112 2v5h4a1 1 0 01.82 1.573l-7 10A1 1 0 018 18v-5H4a1 1 0 01-.82-1.573l7-10a1 1 0 011.12-.38z" clipRule="evenodd" />
                  </svg>
                  <span>Instant Activation</span>
                </div>
                <div className="inline-flex items-center gap-1.5 rounded-full bg-white/80 border border-purple-200/60 px-3 py-1.5 text-xs font-medium text-purple-700">
                  <Tv className="h-3 w-3 shrink-0" />
                  <span>18,500+ Channels</span>
                </div>
              </div>

              {/* CTA Buttons */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center lg:justify-start gap-3 pt-1">
                <a
                  href="#catalog"
                  className="inline-flex h-11 sm:h-12 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 px-6 text-sm sm:text-base font-bold text-white shadow-md hover:from-blue-700 hover:to-blue-800 transition-all"
                >
                  <span>{t('hero.ctaBrowse')}</span>
                  {isRtl ? (
                    <ArrowUpLeft className="h-4 w-4 sm:h-5 sm:w-5 shrink-0" />
                  ) : (
                    <ArrowUpRight className="h-4 w-4 sm:h-5 sm:w-5 shrink-0" />
                  )}
                </a>

                <a
                  href="#binance-flow"
                  className="inline-flex h-11 sm:h-12 items-center justify-center gap-2 rounded-xl border border-zinc-300 bg-white px-6 text-sm sm:text-base font-bold text-zinc-800 hover:bg-zinc-50 transition-colors"
                >
                  <svg className="h-4 w-4 sm:h-5 sm:w-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <span>{t('hero.ctaPayment')}</span>
                </a>
              </div>
            </div>

            {/* Hero Image - Clean & Fast */}
            <div className="lg:col-span-7 w-full max-w-full lg:max-w-none mx-auto min-w-0">
              <HeroShowcase
                title={t('hero.title')}
                captionLeft={t('hero.captionLeft')}
                captionRight={t('hero.captionRight')}
                mediaUrl={settings.heroMediaUrl}
                mediaType={settings.heroMediaType}
                mediaUpdatedAt={settings.heroMediaUpdatedAt}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Simple & Harmonious Subscriptions Catalog */}
      <section id="catalog" className="bg-[#F8FAFC] cv-auto">
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 py-10 sm:py-16">
          <div className="mb-8 sm:mb-10 flex flex-col md:flex-row md:items-center justify-between gap-4 sm:gap-6">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-blue-700">{t('catalog.kicker')}</p>
              <h2 className="mt-1 font-display text-2xl sm:text-3xl font-extrabold text-zinc-900">
                {t('catalog.title')}
              </h2>
            </div>

            <div className="w-full md:w-auto flex items-center gap-1 rounded-xl border border-zinc-200/80 bg-white p-1 overflow-x-auto">
              {(
                [
                  { id: 'all', label: t('catalog.tabAll') },
                  { id: 'top', label: t('catalog.tabTop') },
                  { id: 'popular', label: t('catalog.tabPopular') },
                  { id: 'new', label: t('cat.new') },
                  { id: 'standard', label: t('cat.standard') },
                ] as const
              )
                .filter(
                  (tab) =>
                    tab.id === 'all' || localizedPlans.some((p) => p.category === tab.id),
                )
                .map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFilter(tab.id)}
                    className={`flex-1 md:flex-none rounded-lg px-3 sm:px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 text-center ${
                      filter === tab.id
                        ? 'bg-blue-700 text-white shadow-xs'
                        : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
            </div>
          </div>

          <div className="space-y-7">
            {/* Top Plans: Large Side-by-Side Cards */}
            {topList.length > 0 && (
              <div
                className={`grid grid-cols-1 gap-5 sm:gap-6 ${
                  topList.length === 3 || topList.length >= 5
                    ? 'sm:grid-cols-2 lg:grid-cols-3'
                    : 'sm:grid-cols-2'
                }`}
              >
                {topList.map((plan, index) => (
                  <article
                    key={plan.id}
                    className="relative min-w-0 w-full flex flex-col rounded-2xl border border-zinc-200 bg-white p-2.5 hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-sm"
                  >
                    
                    <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl bg-zinc-950">
                      {!brokenImages[plan.id] ? (
                        <img
                          src={plan.imageUrl}
                          alt={plan.title}
                          loading="lazy"
                          decoding="async"
                          referrerPolicy="no-referrer"
                          onError={() => markImageBroken(plan.id)}
                          className="relative z-10 h-full w-full object-contain"
                        />                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-zinc-100">
                          <Tv className="h-9 w-9 text-zinc-400" />
                        </div>
                      )}
                    </div>

                    <div className="flex flex-1 flex-col justify-between p-3.5 sm:p-4 pt-4 sm:pt-5 space-y-4 min-w-0">
                      <div className="space-y-2.5 min-w-0">
                        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-xs">
                          <span className={`font-bold ${CATEGORY_TEXT_TONE[plan.category]}`}>
                            {categoryLabel(plan.category)}
                          </span>
                          <span className="text-zinc-500 tabular-nums">
                            {plan.quality} ·{' '}
                            {t('plan.channels', { count: plan.channelsCount.toLocaleString() })}
                          </span>
                        </div>

                        <h3 className="font-display text-lg sm:text-xl font-bold text-zinc-900 break-words">
                          {plan.title}
                        </h3>
                        <p className="text-sm text-zinc-600 leading-relaxed break-words">{plan.subtitle}</p>

                        <ul className="space-y-1.5 pt-2 border-t border-zinc-100">
                          {plan.features.slice(0, 3).map((feat, idx) => (
                            <li key={idx} className="flex items-start gap-2 text-xs text-zinc-600 min-w-0">
                              <Check className="h-3.5 w-3.5 text-blue-700 shrink-0 mt-0.5" />
                              <span className="break-words">{feat}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 pt-4">
                        <div className="flex items-baseline gap-1.5">
                          <span className="font-mono text-2xl font-bold text-zinc-900 tabular-nums">
                            {formatCurrency(plan.priceUsdt, settings)}
                          </span>
                          <span className="text-xs text-zinc-500">
                            {formatPerYearLabel(t('plan.perYear'), settings)}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => onSelectPlan(plan)}
                          className="inline-flex h-10 items-center justify-center rounded-xl bg-blue-700 px-5 sm:px-6 text-xs font-semibold text-white hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
                        >
                          {t('plan.subscribeNow')}
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}

            {/* Other Plans: Smaller Compact Cards (4 per row on desktop) */}
            {compactList.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
                {compactList.map((plan, index) => (
                  <article
                    key={plan.id}
                    className="relative min-w-0 w-full flex flex-col rounded-2xl border border-zinc-200 bg-white p-2 hover:-translate-y-0.5 hover:border-zinc-300 hover:shadow-sm"
                  >
                    
                    <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl bg-zinc-950">
                      {!brokenImages[plan.id] ? (
                        <img
                          src={plan.imageUrl}
                          alt={plan.title}
                          loading="lazy"
                          decoding="async"
                          referrerPolicy="no-referrer"
                          onError={() => markImageBroken(plan.id)}
                          className="relative z-10 h-full w-full object-contain"
                        />                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-zinc-100">
                          <Tv className="h-7 w-7 text-zinc-400" />
                        </div>
                      )}
                    </div>

                    <div className="flex flex-1 flex-col justify-between p-3 sm:p-3.5 pt-3.5 sm:pt-4 space-y-3 min-w-0">
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                          <span className={`font-bold ${CATEGORY_TEXT_TONE[plan.category]}`}>
                            {categoryLabel(plan.category)}
                          </span>
                          <span className="text-zinc-500">{plan.quality}</span>
                        </div>

                        <h3 className="font-display text-base font-bold text-zinc-900 break-words">
                          {plan.title}
                        </h3>
                        <p className="text-xs text-zinc-600 leading-relaxed line-clamp-2 break-words">
                          {plan.subtitle}
                        </p>
                        <p className="text-[11px] text-zinc-500 pt-0.5 tabular-nums">
                          {t('plan.channels', { count: plan.channelsCount.toLocaleString() })} ·{' '}
                          {t('plan.vod', { count: plan.vodCount.toLocaleString() })}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-100 pt-3">
                        <div className="flex items-baseline gap-1">
                          <span className="font-mono text-lg font-bold text-zinc-900 tabular-nums">
                            {formatCurrency(plan.priceUsdt, settings)}
                          </span>
                          <span className="text-[11px] text-zinc-500">
                            {formatPerYearLabel(t('plan.perYear'), settings)}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => onSelectPlan(plan)}
                          className="inline-flex h-9 items-center justify-center rounded-lg bg-blue-700 px-3.5 text-xs font-semibold text-white hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
                        >
                          {t('plan.subscribeNow')}
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Section 3: Clean Binance Pay Flow */}
      <section id="binance-flow" className="border-t border-zinc-200/80 bg-white cv-auto">
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 py-10 sm:py-16 space-y-8 sm:space-y-10">
          <div className="max-w-xl">
            <p className="text-xs font-semibold text-blue-700">{t('flow.kicker')}</p>
            <h2 className="mt-1 font-display text-2xl sm:text-3xl font-extrabold text-zinc-900">
              {t('flow.title')}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
            <div className="rounded-2xl border border-zinc-200/80 bg-[#F8FAFC] p-5 sm:p-6 space-y-2 min-w-0">
              <h3 className="font-display text-base font-bold text-zinc-900">
                {t('flow.step1Title')}
              </h3>
              <p className="text-sm text-zinc-600 leading-relaxed">{t('flow.step1Desc')}</p>
            </div>
            <div className="rounded-2xl border border-zinc-200/80 bg-[#F8FAFC] p-5 sm:p-6 space-y-2 min-w-0">
              <h3 className="font-display text-base font-bold text-zinc-900">
                {t('flow.step2Title')}
              </h3>
              <p className="text-sm text-zinc-600 leading-relaxed">{t('flow.step2Desc')}</p>
            </div>
            <div className="rounded-2xl border border-zinc-200/80 bg-[#F8FAFC] p-5 sm:p-6 space-y-2 min-w-0">
              <h3 className="font-display text-base font-bold text-zinc-900">
                {t('flow.step3Title')}
              </h3>
              <p className="text-sm text-zinc-600 leading-relaxed">{t('flow.step3Desc')}</p>
            </div>
          </div>
        </div>
      </section>

      {/* Quiet Footer with YouTube & Facebook Buttons */}
      <footer className="border-t border-zinc-200/80 bg-[#F8FAFC] pb-24 sm:pb-10">
        <div className="mx-auto flex w-full max-w-6xl flex-col md:flex-row items-center justify-between gap-4 px-4 sm:px-6 py-7 text-xs text-zinc-500">
          <div className="flex flex-wrap items-center justify-center gap-3.5 text-center sm:text-start">
            <BrandMark brandName={settings.brandName} size="sm" />
            <span className="hidden sm:inline-block h-6 w-px bg-zinc-200" aria-hidden="true" />
            <p>
              {t('footer.copyright', {
                year: new Date().getFullYear(),
                brand: settings.brandName,
              })}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-5">
            <div className="flex items-center gap-2">
              <a
                href={
                  settings.youtubeUrl
                    ? /^https?:\/\//i.test(settings.youtubeUrl)
                      ? settings.youtubeUrl
                      : `https://${settings.youtubeUrl}`
                    : 'https://www.youtube.com'
                }
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3.5 text-xs font-semibold text-zinc-800 hover:border-red-300 hover:bg-red-50/50 hover:text-red-600 transition-colors whitespace-nowrap"
              >
                <svg
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                  className="h-4 w-4 text-red-600 fill-current shrink-0"
                >
                  <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814ZM9.545 15.568V8.432L15.818 12l-6.273 3.568Z" />
                </svg>
                <span>{t('footer.youtube')}</span>
              </a>

              <a
                href={
                  settings.facebookUrl
                    ? /^https?:\/\//i.test(settings.facebookUrl)
                      ? settings.facebookUrl
                      : `https://${settings.facebookUrl}`
                    : 'https://www.facebook.com'
                }
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3.5 text-xs font-semibold text-zinc-800 hover:border-blue-300 hover:bg-blue-50/50 hover:text-blue-700 transition-colors whitespace-nowrap"
              >
                <svg
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                  className="h-4 w-4 text-blue-600 fill-current shrink-0"
                >
                  <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073Z" />
                </svg>
                <span>{t('footer.facebook')}</span>
              </a>
            </div>

            <div className="flex items-center gap-4">
              {settings.supportEmail && (
                <a
                  href={`mailto:${settings.supportEmail}`}
                  className="font-mono text-zinc-600 hover:text-blue-700 transition-colors"
                >
                  {settings.supportEmail}
                </a>
              )}
              <button
                type="button"
                onClick={onOpenAdmin}
                className="font-medium text-zinc-700 hover:text-blue-700 transition-colors"
              >
                {t('footer.adminPanel')}
              </button>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};
