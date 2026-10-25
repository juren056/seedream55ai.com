// Retain legacy video tools while focusing organic discovery on images.
// Crawlers must still be allowed to read these pages' noindex directives.
import { isRetiredPublicPath } from '@/lib/public-brand';

export const SEARCH_EXCLUDED_PATHS = new Set([
  '/ai-video-generator',
  '/minimax-h3',
  '/seedance-2-5',
  // Preserve historical named-model articles and their evidence at their URLs.
  // They have no equivalent Seedream replacement and leave organic discovery.
  '/posts/nano-banana-21-vs-pro',
  '/nano-banana-2-1-vs-pro',
  '/vs-pro',
  '/vs-2',
  '/vs-gpt-image',
  '/guide/nano-banana-2-to-2-1',
]);

export function isSearchExcludedPath(path: string): boolean {
  return (
    isRetiredPublicPath(path) ||
    SEARCH_EXCLUDED_PATHS.has(path.replace(/\/$/, '') || '/')
  );
}
