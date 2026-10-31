import { NANO_SITE_PAGES } from '@/config/nano-site';
import {
  PUBLIC_MODEL_PAGES,
  PUBLIC_TOOL_PAGES,
} from '@/config/public-creative';
import { isSearchExcludedPath } from '@/config/search-indexing';

// Recorded substantive changes, not a build/request timestamp. See
// docs/sitemap-refresh.md for the reviewed source revisions behind these dates.
const contentUpdates = new Map<string, string>([
  ...[
    '/',
    '/prompts/chinese',
    '/evaluation-method',
    '/blog/readable-text-in-ai-images',
    '/mcp',
    '/free',
    '/pricing',
    '/wan-3-0',
    '/seedance-2-5-draft-mode',
    '/blog/commercial-use-and-watermarks',
  ].map((path): [string, string] => [path, '2026-10-18']),
  ['/contact', '2026-10-13'],
  ['/about', '2026-10-13'],
  ['/privacy-policy', '2026-10-13'],
  ['/models', '2026-10-12'],
  ...PUBLIC_MODEL_PAGES.filter(
    (page) => !page.seoTitle && !['/', '/nano-banana-pro'].includes(page.path)
  ).map((page): [string, string] => [page.path, '2026-10-12']),
  ...PUBLIC_TOOL_PAGES.filter(
    (page) => !page.seoTitle && page.path !== '/image-background-remover'
  ).map((page): [string, string] => [page.path, '2026-10-12']),
  // Substantive Seedream copy/default-model changes: 4e68b29 (public brand
  // cleanup), e0b14a3 (reviewed en/zh publication), ab14c5f (model controls).
  // Do not replace article metadata or refresh untouched URLs on every deploy.
  ...[
    ...Object.values(NANO_SITE_PAGES).map((page) => page.path),
    ...PUBLIC_TOOL_PAGES.map((page) => page.path),
    '/models',
    '/tools',
    '/seedream-5-pro',
    '/prompts/chinese',
  ]
    .filter((path) => !isSearchExcludedPath(path))
    .map((path): [string, string] => [path, '2026-10-26']),
  // Owner-approved image-text workflow, verified source cases and guides.
  ...[
    '/',
    '/blog/readable-text-in-ai-images',
    '/blog/seedream-model-guide',
    '/blog/seedream-bilingual-poster-guide',
    '/add-text-to-image',
    '/image-layers-editor',
  ].map((path): [string, string] => [path, '2026-10-29']),
  ...[
    '/prompts/poster',
    '/prompts/product',
    '/prompts/typography',
    '/prompts/infographic',
    '/prompts/ecommerce',
  ].map((path): [string, string] => [path, '2026-10-31']),
]);

export function sitemapLastModified(
  path: string,
  previous?: string
): string | undefined {
  const updated = contentUpdates.get(path || '/');
  if (!updated) return previous;
  // A later editorial/DB date must never be replaced by this historical record.
  return previous && Date.parse(previous) > Date.parse(updated)
    ? previous
    : updated;
}
