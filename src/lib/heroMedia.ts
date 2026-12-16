export const DEFAULT_HERO_YOUTUBE_ID = 'aiEFR0g2UPo';
export const DEFAULT_HERO_YOUTUBE_URL = `https://www.youtube.com/embed/${DEFAULT_HERO_YOUTUBE_ID}`;
export const LEGACY_DEFAULT_HERO_VIDEO = '/assets/hero/hero-showcase.mp4';

export type HeroMediaKind = 'video' | 'gif' | 'image' | 'youtube';

/**
 * Extracts a YouTube 11-character video ID from an <iframe> embed snippet,
 * watch/shorts/youtu.be/embed URL, or a bare video ID.
 */
export function extractYouTubeVideoId(input: string): string | null {
  const trimmed = (input || '').trim();
  if (!trimmed) return null;

  // If an <iframe> snippet was pasted, pull out its src attribute first.
  const srcMatch = trimmed.match(/<iframe[^>]+src=["']([^"']+)["']/i);
  const candidate = srcMatch?.[1] ? srcMatch[1].trim() : trimmed;

  const patterns = [
    /(?:youtube\.com\/embed\/|youtube-nocookie\.com\/embed\/)([a-zA-Z0-9_-]{11})/,
    /(?:youtube\.com\/watch\?(?:.*&)?v=|youtube\.com\/shorts\/|youtu\.be\/)([a-zA-Z0-9_-]{11})/,
  ];

  for (const pattern of patterns) {
    const match = candidate.match(pattern);
    if (match?.[1]) return match[1];
  }

  // Bare 11-char YouTube ID
  if (/^[a-zA-Z0-9_-]{11}$/.test(candidate)) {
    return candidate;
  }

  return null;
}

/**
 * Normalizes a YouTube link or <iframe> snippet into a clean canonical embed URL.
 * Non-YouTube URLs/data-URLs are returned trimmed unchanged.
 */
export function normalizeHeroMediaInput(input: string): string {
  const trimmed = (input || '').trim();
  if (!trimmed) return '';
  const ytId = extractYouTubeVideoId(trimmed);
  if (ytId) {
    return `https://www.youtube.com/embed/${ytId}`;
  }
  return trimmed;
}

/**
 * Builds a clean, uncropped, 1080p-preferred, autoplaying & looping YouTube embed URL
 * without player controls or branding overlays.
 */
export function buildYouTubeEmbedUrl(videoId: string): string {
  const params = new URLSearchParams({
    autoplay: '1',
    mute: '1',
    loop: '1',
    playlist: videoId,
    controls: '0',
    modestbranding: '1',
    rel: '0',
    iv_load_policy: '3',
    disablekb: '1',
    fs: '0',
    playsinline: '1',
    vq: 'hd1080',
  });
  return `https://www.youtube.com/embed/${videoId}?${params.toString()}`;
}

/**
 * Infers the hero media type from a URL, data URL, or embed snippet.
 */
export function inferHeroMediaType(input: string): HeroMediaKind {
  if (extractYouTubeVideoId(input)) return 'youtube';
  const lower = (input || '').trim().toLowerCase();
  if (lower.startsWith('data:image/gif') || /\.gif(\?|#|$)/i.test(lower)) return 'gif';
  if (lower.startsWith('data:image/') || /\.(png|jpe?g|webp|avif)(\?|#|$)/i.test(lower)) return 'image';
  return 'video';
}
