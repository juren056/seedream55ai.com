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
  ...[
    '/',
    '/models',
    '/pricing',
    '/free',
    '/guide',
    '/ai-product-photo-generator',
    '/ai-poster-generator',
    '/prompts/product',
    '/blog/product-photo-prompts',
    '/prompts/chinese',
    '/blog/readable-text-in-ai-images',
    '/blog/seedream-bilingual-poster-guide',
    '/blog/seedream-model-guide',
  ].map((path): [string, string] => [path, '2026-11-09']),
  ...[
    '/models',
    '/seedream-5-5-pro',
    '/blog/seedream-5-5-release',
    '/blog/image-export-resolution',
    '/image-background-remover',
    '/ai-image-upscaler',
    '/remove-matcha-filter',
    '/pixel-art-generator',
  ].map((path): [string, string] => [path, '2026-11-15']),
  // Reviewed homepage generator workflows and official-case content refresh.
  ['/', '2026-11-18'],
  // SEO audit repair: model-specific editorial guidance, discovery links and
  // distinct collection/how-to summaries. Only edited public pages are dated.
  ...[
    '/guide',
    '/blog',
    '/pricing',
    '/blog/seedream-5-5-vs-midjourney',
    '/blog/seedream-5-5-vs-gpt-image-2-5',
    '/blog/seedream-5-5-vs-seedream-5-0-pro',
    '/blog/seedream-5-5-vs-nano-banana-2-1',
    '/blog/seedream-5-5-how-to-use',
    '/prompts/transparent-assets',
    '/prompts/multi-round-editing',
    '/prompts/small-text',
  ].map((path): [string, string] => [path, '2026-11-21']),
  // Verified sizing exercise and localized delivery links.
  ['/blog/image-export-resolution', '2026-11-26'],
  ['/pixel-art-generator', '2026-11-26'],
  ['/remove-matcha-filter', '2026-11-26'],
  ['/prompts', '2026-12-03'],
  // New free-tool directory and discovery links published in all four locales.
  ['/tools', '2026-12-03'],
]);

export function sitemapLastModified(
  path: string,
  previous?: string,
  locale?: string
): string | undefined {
  const updated = contentUpdates.get(path || '/');
  const contentDate = !updated
    ? previous
    : previous && Date.parse(previous) > Date.parse(updated)
      ? previous
      : updated;
  // Spanish publication is a lower bound, never an override of newer edits.
  if (
    locale === 'es' &&
    (!contentDate || Date.parse(contentDate) < Date.parse('2026-11-26'))
  )
    return '2026-11-26';
  // A later editorial/DB date must never be replaced by this historical record.
  return contentDate;
}
