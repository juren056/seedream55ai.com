import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

import settings from '../project.inlang/settings.json';
import archived from '../src/config/locale/archived-locales.json';
import { unpublishedLocaleTarget } from '../src/config/locale/publication';
import publicPaths from '../src/config/public-prerender-paths.json';

assert.deepEqual(settings.locales, ['en', 'zh', 'ja']);
assert.equal(archived.length, 15);
assert.equal(publicPaths.length, 255);
for (const locale of archived) {
  assert(
    existsSync(`messages/${locale}.json`),
    `Keep ${locale} translations for later`
  );
  const prefix = locale.toLowerCase();
  const target = prefix === 'zh-tw' ? '/zh' : '';
  assert.equal(unpublishedLocaleTarget(`/${prefix}`), target || '/');
  assert.equal(
    unpublishedLocaleTarget(`/${prefix}/pricing`),
    `${target}/pricing`
  );
  assert.equal(
    unpublishedLocaleTarget(`/${prefix}/blog/seedream-model-guide.html`),
    `${target}/blog/seedream-model-guide`
  );
  assert.equal(unpublishedLocaleTarget(`/${prefix}.html`), target || '/');
}
for (const path of publicPaths)
  assert.equal(unpublishedLocaleTarget(path), null, path);
for (const path of [
  '/',
  '/zh',
  '/zh/pricing',
  '/ja',
  '/ja/pricing',
  '/api/studio/run',
  '/settings',
  '/%zz',
]) {
  assert.equal(unpublishedLocaleTarget(path), null);
}
assert.equal(unpublishedLocaleTarget('/%72u/pricing'), '/pricing');
assert.equal(unpublishedLocaleTarget('/ru//evil.example'), '/evil.example');
assert(!unpublishedLocaleTarget('/ru//evil.example')!.startsWith('//'));
const vite = readFileSync('vite.config.ts', 'utf8');
for (const locale of archived)
  assert(!vite.includes(`['${locale}',`), `Inactive compiler URL: ${locale}`);
console.log(
  'English/Chinese/Japanese publication, 15 recoverable translations and safe temporary targets verified.'
);
