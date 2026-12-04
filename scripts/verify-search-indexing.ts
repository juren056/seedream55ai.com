import assert from 'node:assert/strict';

import {
  isSearchExcludedPath,
  SEARCH_EXCLUDED_PATHS,
} from '../src/config/search-indexing';
import { publishedIndexableLocales, seoHead } from '../src/lib/seo';
import { locales } from '../src/paraglide/runtime.js';

for (const path of SEARCH_EXCLUDED_PATHS) {
  assert(isSearchExcludedPath(`${path}/`));
  for (const locale of locales) {
    const head = seoHead({
      locale,
      path,
      title: 'Legacy video workspace',
      description: 'Existing video functionality remains accessible.',
    });
    assert(
      head.meta.some(
        (item) =>
          'name' in item &&
          item.name === 'robots' &&
          item.content === 'noindex, follow'
      )
    );
    assert.equal(
      head.links.filter((item) => item.rel === 'alternate').length,
      0
    );
    const canonical = head.links.find((item) => item.rel === 'canonical');
    assert(
      canonical?.href.endsWith(path),
      'Excluded pages must retain their own canonical, not point to the homepage'
    );
  }
}
const indexablePages = [
  { path: '/', locales: ['en', 'zh', 'ja'] },
  { path: '/prompts', locales: ['en', 'zh', 'ja'] },
  { path: '/models', locales: ['en', 'zh', 'ja'] },
  { path: '/seedream-5-5-pro', locales: ['en', 'zh', 'ja'] },
  { path: '/ai-image-upscaler', locales: ['en'] },
  { path: '/image-background-remover', locales: ['en', 'zh', 'ja'] },
  { path: '/pixel-art-generator', locales: ['en', 'zh', 'ja'] },
  { path: '/remove-matcha-filter', locales: ['en', 'zh', 'ja'] },
  { path: '/terms-of-service', locales: ['en', 'zh', 'ja'] },
];
for (const { path, locales: indexableLocales } of indexablePages) {
  assert(!isSearchExcludedPath(path));
  assert.deepEqual(
    publishedIndexableLocales(path, indexableLocales),
    indexableLocales
  );
  for (const locale of indexableLocales) {
    const head = seoHead({
      locale,
      path,
      indexableLocales,
      title: 'Image workspace',
      description: 'Image generation and editing.',
    });
    assert(!head.meta.some((item) => 'name' in item && item.name === 'robots'));
    assert.equal(
      head.links.filter((item) => item.rel === 'alternate').length,
      indexableLocales.length + 1
    );
  }
}
// A representation link is not an additional English language variant.
const markdownHead = seoHead({
  locale: 'en',
  path: '/',
  title: 'Image workspace',
  description: 'Image generation and editing.',
  markdownPath: '/index.md',
});
assert.equal(
  markdownHead.links.filter(
    (item) => 'hreflang' in item && item.hreflang === 'en'
  ).length,
  1
);
const markdownLink = markdownHead.links.find(
  (item) => 'type' in item && item.type === 'text/markdown'
);
assert(markdownLink && !('hreflang' in markdownLink));
console.log(
  `Search policy passed: ${SEARCH_EXCLUDED_PATHS.size} legacy paths × ${locales.length} locales; ${indexablePages.length} public paths across their published locales.`
);
