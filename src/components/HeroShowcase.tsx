import React, { memo, useEffect, useState } from 'react';
import { Check, Tv } from 'lucide-react';
import {
  buildYouTubeEmbedUrl,
  DEFAULT_HERO_YOUTUBE_URL,
  extractYouTubeVideoId,
  HeroMediaKind,
  LEGACY_DEFAULT_HERO_VIDEO,
} from '../lib/heroMedia';

interface HeroShowcaseProps {
  title: string;
  captionLeft: string;
  captionRight: string;
  mediaUrl?: string;
  mediaType?: HeroMediaKind;
  mediaUpdatedAt?: number;
}

/**
 * Clean, lightweight hero video/GIF/YouTube showcase preserving a 16:9 uncropped
 * placement with autoplay and cache-busting when updated from Admin Settings.
 */
export const HeroShowcase: React.FC<HeroShowcaseProps> = memo(({
  title,
  captionLeft,
  captionRight,
  mediaUrl,
  mediaType,
  mediaUpdatedAt,
}) => {
  const [mediaError, setMediaError] = useState(false);

  const trimmedUrl = (mediaUrl || '').trim();
  const rawUrl =
    !trimmedUrl || trimmedUrl === LEGACY_DEFAULT_HERO_VIDEO
      ? DEFAULT_HERO_YOUTUBE_URL
      : trimmedUrl;
  const youtubeId = extractYouTubeVideoId(rawUrl);
  const youtubeEmbedUrl = youtubeId ? buildYouTubeEmbedUrl(youtubeId) : null;

  const isDataUrl = rawUrl.startsWith('data:');
  const resolvedUrl =
    !youtubeId && !isDataUrl && mediaUpdatedAt && mediaUpdatedAt > 0
      ? `${rawUrl}${rawUrl.includes('?') ? '&' : '?'}v=${mediaUpdatedAt}`
      : rawUrl;

  const lower = rawUrl.toLowerCase();
  const isGifOrImage =
    !youtubeId &&
    (mediaType === 'gif' ||
      mediaType === 'image' ||
      lower.startsWith('data:image/') ||
      /\.(gif|png|jpe?g|webp|avif)(\?|#|$)/i.test(lower));

  useEffect(() => {
    setMediaError(false);
  }, [resolvedUrl, youtubeEmbedUrl]);

  return (
    <div className="relative rounded-2xl border border-blue-200/80 bg-white p-1.5 sm:p-2 shadow-lg">
      <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-zinc-950">
        {youtubeEmbedUrl ? (
          <iframe
            key={youtubeEmbedUrl}
            src={youtubeEmbedUrl}
            title={title || 'YouTube video player'}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
            className="h-full w-full border-0 pointer-events-none select-none"
          />
        ) : !mediaError ? (
          isGifOrImage ? (
            <img
              key={resolvedUrl}
              src={resolvedUrl}
              alt={title}
              decoding="async"
              fetchPriority="high"
              onError={() => setMediaError(true)}
              className="h-full w-full object-cover block contrast-[1.04] saturate-[1.06] transform-gpu"
            />
          ) : (
            <video
              key={resolvedUrl}
              src={resolvedUrl}
              aria-label={title}
              autoPlay
              loop
              muted
              playsInline
              preload="auto"
              disablePictureInPicture
              onError={() => setMediaError(true)}
              className="h-full w-full object-cover block contrast-[1.04] saturate-[1.06] transform-gpu"
            />
          )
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
