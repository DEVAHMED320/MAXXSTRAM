import React, { memo, useState } from 'react';
import { Check, Tv } from 'lucide-react';

interface HeroShowcaseProps {
  title: string;
  captionLeft: string;
  captionRight: string;
}

/**
 * Clean, lightweight hero video showcase preserving the exact 16:10 framed
 * placement without image slides or periodic re-renders.
 */
export const HeroShowcase: React.FC<HeroShowcaseProps> = memo(({
  title,
  captionLeft,
  captionRight,
}) => {
  const [videoError, setVideoError] = useState(false);

  return (
    <div className="relative rounded-2xl border border-blue-200/80 bg-white p-1.5 sm:p-2 shadow-lg">
      <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl bg-zinc-950">
        {!videoError ? (
          <video
            src="/assets/hero/hero-showcase.mp4"
            aria-label={title}
            autoPlay
            loop
            muted
            playsInline
            preload="auto"
            disablePictureInPicture
            onError={() => setVideoError(true)}
            className="h-full w-full object-cover block"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-zinc-100 to-zinc-200 p-4 text-center">
            <Tv className="h-10 w-10 text-blue-600 mb-2" />
            <p className="font-display text-base font-bold text-zinc-900">4K Ultra HD IPTV</p>
          </div>
        )}
      </div>

      {/* Clean Caption Bar */}
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 px-2 pt-2 sm:pt-2.5 text-[11px] sm:text-xs">
        <span className="inline-flex items-center gap-1.5 text-zinc-700 font-medium">
          <svg className="h-3.5 w-3.5 text-blue-600 shrink-0" fill="currentColor" viewBox="0 0 20 20">
            <path d="M2 6a2 2 0 012-2h6a2 2 0 012 2v8a2 2 0 01-2 2H4a2 2 0 01-2-2V6zM14.553 7.106A1 1 0 0014 8v4a1 1 0 00.553.894l2 1A1 1 0 0018 13V7a1 1 0 00-1.447-.894l-2 1z" />
          </svg>
          {captionLeft}
        </span>

        <span className="inline-flex items-center gap-1.5 text-emerald-700 font-medium">
          <Check className="h-3.5 w-3.5 shrink-0" />
          {captionRight}
        </span>
      </div>
    </div>
  );
});

HeroShowcase.displayName = 'HeroShowcase';
