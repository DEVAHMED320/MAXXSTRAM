import React, { memo, useEffect, useState } from 'react';
import { Check, Tv } from 'lucide-react';

const HERO_SLIDES = [
  { src: '/assets/aistudio/1000010284_2f258f13.jpg', durationMs: 4000, label: 'Maxxstram 4K' },
  { src: '/assets/hero/hero-sports.jpg', durationMs: 2000, label: 'Live Sports' },
  { src: '/assets/hero/hero-cinema.jpg', durationMs: 2000, label: '4K Cinema' },
  { src: '/assets/hero/hero-series.jpg', durationMs: 2000, label: 'Series VOD' },
  { src: '/assets/hero/hero-kids.jpg', durationMs: 2000, label: 'Kids & Family' },
];

interface HeroShowcaseProps {
  title: string;
  captionLeft: string;
  captionRight: string;
}

/**
 * Isolated hero showcase carousel so slide transitions do not re-render
 * the entire Storefront, and only the active + next slide are mounted/decoded.
 */
export const HeroShowcase: React.FC<HeroShowcaseProps> = memo(({
  title,
  captionLeft,
  captionRight,
}) => {
  const [heroSlideIdx, setHeroSlideIdx] = useState(0);
  const [brokenSlides, setBrokenSlides] = useState<Record<number, boolean>>({});

  useEffect(() => {
    const duration = HERO_SLIDES[heroSlideIdx]?.durationMs ?? 2000;
    const timer = window.setTimeout(() => {
      setHeroSlideIdx((prev) => (prev + 1) % HERO_SLIDES.length);
    }, duration);
    return () => window.clearTimeout(timer);
  }, [heroSlideIdx]);

  const nextSlideIdx = (heroSlideIdx + 1) % HERO_SLIDES.length;

  return (
    <div className="relative rounded-2xl border border-blue-200/80 bg-white p-1.5 sm:p-2 shadow-lg">
      <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl bg-zinc-950">
        {HERO_SLIDES.map((slide, idx) => {
          const isActive = idx === heroSlideIdx;
          const shouldRender = isActive || idx === nextSlideIdx;
          if (!shouldRender) {
            return null;
          }

          return (
            <div
              key={slide.src}
              aria-hidden={!isActive}
              className={`absolute inset-0 transition-opacity duration-500 ${
                isActive ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
              }`}
            >
              {!brokenSlides[idx] ? (
                <img
                  src={slide.src}
                  alt={`${title} - ${slide.label}`}
                  referrerPolicy="no-referrer"
                  decoding="async"
                  fetchPriority={idx === 0 ? 'high' : 'low'}
                  onError={() => setBrokenSlides((prev) => ({ ...prev, [idx]: true }))}
                  className="relative z-10 h-full w-full object-contain"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-zinc-100 to-zinc-200 p-4 text-center">
                  <Tv className="h-10 w-10 text-blue-600 mb-2" />
                  <p className="font-display text-base font-bold text-zinc-900">4K Ultra HD IPTV</p>
                  <p className="text-xs text-zinc-600 mt-1">{slide.label}</p>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Caption & Slide Indicators */}
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 px-2 pt-2 sm:pt-2.5 text-[11px] sm:text-xs">
        <span className="inline-flex items-center gap-1.5 text-zinc-700 font-medium">
          <svg className="h-3.5 w-3.5 text-blue-600 shrink-0" fill="currentColor" viewBox="0 0 20 20">
            <path d="M2 6a2 2 0 012-2h6a2 2 0 012 2v8a2 2 0 01-2 2H4a2 2 0 01-2-2V6zM14.553 7.106A1 1 0 0014 8v4a1 1 0 00.553.894l2 1A1 1 0 0018 13V7a1 1 0 00-1.447-.894l-2 1z" />
          </svg>
          {captionLeft}
        </span>

        {/* Slide Indicators */}
        <div className="flex items-center gap-1.5 order-last sm:order-none w-full sm:w-auto justify-center pt-1 sm:pt-0" aria-label="Showcase slides">
          {HERO_SLIDES.map((slide, idx) => (
            <button
              key={slide.src}
              type="button"
              onClick={() => setHeroSlideIdx(idx)}
              aria-label={slide.label}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                idx === heroSlideIdx
                  ? 'w-5 bg-blue-600'
                  : 'w-1.5 bg-zinc-300 hover:bg-zinc-400'
              }`}
            />
          ))}
        </div>

        <span className="inline-flex items-center gap-1.5 text-emerald-700 font-medium">
          <Check className="h-3.5 w-3.5 shrink-0" />
          {captionRight}
        </span>
      </div>
    </div>
  );
});

HeroShowcase.displayName = 'HeroShowcase';
