export const HERO_VIDEO_URL = '/videos/hero-eden.mp4';

/**
 * Unwraps Next.js static image imports ({ src, width, height }) into plain URL strings
 * while passing string paths and nullish values through safely.
 */
export function assetSrc(asset) {
  if (!asset) return '';
  if (typeof asset === 'string') return asset;
  if (typeof asset === 'object' && typeof asset.src === 'string') return asset.src;
  return '';
}
