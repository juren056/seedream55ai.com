import assert from 'node:assert/strict';

import { sitemapLastModified } from '../src/config/sitemap-updates';

assert.equal(sitemapLastModified('', '2026-10-10'), '2026-11-18');
assert.equal(sitemapLastModified('/', '2026-10-10'), '2026-11-18');
assert.equal(sitemapLastModified('/pricing', '2026-10-10'), '2026-11-21');
assert.equal(sitemapLastModified('/models', '2026-10-06'), '2026-11-15');
assert.equal(
  sitemapLastModified('/seedream-5-pro', '2026-10-06'),
  '2026-10-26'
);
assert.equal(
  sitemapLastModified('/ai-image-editor', '2026-10-06'),
  '2026-10-26'
);
assert.equal(
  sitemapLastModified('/nano-banana-pro', '2026-10-10'),
  '2026-10-10'
);
assert.equal(sitemapLastModified('/contact', '2026-09-01'), '2026-10-13');
assert.equal(sitemapLastModified('/untouched'), undefined);
assert.equal(
  sitemapLastModified('/blog/example', '2026-10-09T12:00:00Z'),
  '2026-10-09T12:00:00Z'
);
assert.equal(
  sitemapLastModified('/', '2026-12-02T12:00:00Z'),
  '2026-12-02T12:00:00Z'
);
assert.equal(sitemapLastModified('/evaluation-method'), '2026-10-18');
assert.equal(sitemapLastModified('/tools'), '2026-12-03');
assert.equal(
  sitemapLastModified('/free-tools', '2026-12-03', 'es'),
  '2026-12-03'
);
assert.equal(
  sitemapLastModified('/image-color-picker', '2026-12-03', 'es'),
  '2026-12-03'
);
assert.equal(sitemapLastModified('/contact', '2026-10-13', 'es'), '2026-11-26');
assert.equal(sitemapLastModified('/contact', '2026-10-13', 'ja'), '2026-10-13');
assert.equal(
  sitemapLastModified('/blog/example', '2026-12-02T12:00:00Z', 'es'),
  '2026-12-02T12:00:00Z'
);
assert.equal(sitemapLastModified('/untouched', undefined, 'en'), undefined);
console.log(
  'Sitemap freshness: known updates, unchanged paths and later dates passed.'
);
